import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import type { z } from 'zod';
import {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
  RequestFieldSource,
  ServerValidationMode,
  type ApiContractsPayload,
  type ApiEndpointContractItem,
  type ClientApiCallInfo,
  type ExpandedTypeModel,
  type RequestSchemaRef,
  type TsPropertyField,
} from '#storybook/overview/apiContractsTypes';
import { buildZodSchemaNamingIndex, extractZodFields } from './jsonSchemaFieldExtractor';
import type { ApiContractsExtractorConfig } from './types';

type ProjectApiContractsConfig = ApiContractsExtractorConfig<
  ApiEndpointDomain,
  HttpMethod,
  ContractAlignmentStatus,
  EndpointAuthPolicy
>;

interface DiscoveredClientCall {
  contractRefKey?: string;
  info: ClientApiCallInfo;
}

interface SourceLocation {
  filePath: string;
  line: number;
}

function collectTsFiles(
  absDir: string,
  relDir: string,
  excludeIndex = false
): Array<{ absPath: string; relPath: string }> {
  if (!fs.existsSync(absDir)) {
    return [];
  }
  const files: Array<{ absPath: string; relPath: string }> = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const absPath = path.join(absDir, entry.name);
    const relPath = `${relDir}/${entry.name}`;
    if (entry.isDirectory()) {
      files.push(...collectTsFiles(absPath, relPath, excludeIndex));
    } else if (
      entry.isFile() &&
      entry.name.endsWith('.ts') &&
      (!excludeIndex || entry.name !== 'index.ts')
    ) {
      files.push({ absPath, relPath });
    }
  }
  return files;
}

function unwrapExpression(expr: ts.Expression | undefined): ts.Expression | undefined {
  let current = expr;
  while (current && ts.isParenthesizedExpression(current)) {
    current = current.expression;
  }
  return current;
}

function resolveContractRefExpression(
  expr: ts.Expression | undefined,
  contractGroups: ReadonlySet<string>,
  groupSuffix: string
): string | undefined {
  const target = unwrapExpression(expr);
  if (!target || !ts.isPropertyAccessExpression(target)) {
    return undefined;
  }

  const endpointName = target.name.text;
  const owner = unwrapExpression(target.expression);
  if (owner && ts.isIdentifier(owner) && owner.text.endsWith(groupSuffix)) {
    const groupName = owner.text.slice(0, -groupSuffix.length);
    if (contractGroups.has(groupName)) {
      return `${groupName}.${endpointName}`;
    }
  }

  return undefined;
}

function indexContractRefsInDir(
  rootDir: string,
  relDir: string,
  calleeName: string,
  contractGroups: ReadonlySet<string>,
  groupSuffix: string
): Map<string, SourceLocation> {
  const map = new Map<string, SourceLocation>();
  if (contractGroups.size === 0) {
    return map;
  }

  const [calleeRoot, calleeMethod] = calleeName.split('.');

  for (const { absPath, relPath } of collectTsFiles(path.join(rootDir, relDir), relDir)) {
    const sf = ts.createSourceFile(
      path.basename(absPath),
      fs.readFileSync(absPath, 'utf-8'),
      ts.ScriptTarget.Latest,
      true
    );

    const visit = (node: ts.Node): void => {
      if (ts.isCallExpression(node)) {
        const callee = unwrapExpression(node.expression);
        const matchesCallee = calleeMethod
          ? callee !== undefined &&
            ts.isPropertyAccessExpression(callee) &&
            callee.expression.getText(sf) === calleeRoot &&
            callee.name.text === calleeMethod
          : callee !== undefined &&
            ts.isIdentifier(callee) &&
            callee.text === calleeRoot;

        if (matchesCallee) {
          for (const arg of node.arguments) {
            const key = resolveContractRefExpression(arg, contractGroups, groupSuffix);
            if (key && !map.has(key)) {
              const line = sf.getLineAndCharacterOfPosition(arg.getStart(sf)).line + 1;
              map.set(key, { filePath: relPath, line });
            }
          }
        }
      }
      node.forEachChild(visit);
    };

    sf.forEachChild(visit);
  }

  return map;
}

function collectClientApiFnCalls(
  fnName: string,
  paramsText: string,
  bodyNode: ts.Node,
  sf: ts.SourceFile,
  serviceBase: string,
  relPath: string,
  config: ProjectApiContractsConfig,
  contractGroups: ReadonlySet<string>,
  results: DiscoveredClientCall[]
): void {
  const [callerRoot, callerMethod] = config.clientApiCaller.split('.');

  const findCall = (child: ts.Node): void => {
    if (ts.isCallExpression(child)) {
      const line = sf.getLineAndCharacterOfPosition(child.getStart(sf)).line + 1;
      const callee = child.expression;

      if (
        ts.isPropertyAccessExpression(callee) &&
        callee.expression.getText(sf) === callerRoot &&
        callee.name.text === callerMethod
      ) {
        const contractRefKey = resolveContractRefExpression(
          child.arguments[0],
          contractGroups,
          config.contractGroupSuffix
        );
        if (contractRefKey) {
          results.push({
            contractRefKey,
            info: {
              serviceName: `${serviceBase}.${fnName}`,
              filePath: relPath,
              line,
              method: HttpMethod.GET,
              path: '',
              requestTypeString: paramsText || undefined,
            },
          });
          return;
        }
      }

      if (ts.isIdentifier(callee) && callee.text === 'fetch') {
        const firstArg = child.arguments[0];
        if (
          firstArg &&
          (ts.isStringLiteral(firstArg) || ts.isNoSubstitutionTemplateLiteral(firstArg)) &&
          firstArg.text.startsWith('/')
        ) {
          results.push({
            info: {
              serviceName: `${serviceBase}.${fnName}`,
              filePath: relPath,
              line,
              method: HttpMethod.GET,
              path: firstArg.text,
              requestTypeString: paramsText || undefined,
            },
          });
          return;
        }
      }
    }
    child.forEachChild(findCall);
  };

  bodyNode.forEachChild(findCall);
}

function scanClientApiCalls(
  rootDir: string,
  config: ProjectApiContractsConfig,
  contractGroups: ReadonlySet<string>
): DiscoveredClientCall[] {
  const results: DiscoveredClientCall[] = [];
  const files = collectTsFiles(
    path.join(rootDir, config.clientApiDir),
    config.clientApiDir,
    true
  );

  for (const { absPath, relPath } of files) {
    const sf = ts.createSourceFile(
      path.basename(absPath),
      fs.readFileSync(absPath, 'utf-8'),
      ts.ScriptTarget.Latest,
      true
    );
    const serviceBase = path.basename(absPath, '.ts');

    const formatParams = (params: ts.NodeArray<ts.ParameterDeclaration>): string =>
      params
        .map((p) => p.getText(sf))
        .filter((p) => !config.ignoredClientParams.some((ignored) => p.startsWith(ignored)))
        .join(', ');

    const visitFile = (node: ts.Node): void => {
      if (
        ts.isPropertyAssignment(node) &&
        ts.isIdentifier(node.name) &&
        (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer))
      ) {
        collectClientApiFnCalls(
          node.name.text,
          formatParams(node.initializer.parameters),
          node.initializer,
          sf,
          serviceBase,
          relPath,
          config,
          contractGroups,
          results
        );
        return;
      }

      if (
        ts.isFunctionDeclaration(node) &&
        node.name &&
        node.body &&
        node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
      ) {
        collectClientApiFnCalls(
          node.name.text,
          formatParams(node.parameters),
          node.body,
          sf,
          serviceBase,
          relPath,
          config,
          contractGroups,
          results
        );
        return;
      }

      node.forEachChild(visitFile);
    };

    sf.forEachChild(visitFile);
  }

  return results;
}

/**
 * Config-driven API contract extractor producing the Storybook & test verification payload.
 */
export async function buildApiContractsPayload(
  rootDir: string,
  config: ProjectApiContractsConfig
): Promise<ApiContractsPayload> {
  const namingIndex = buildZodSchemaNamingIndex(config.schemas);
  const contractGroups = new Set(Object.keys(config.contracts));
  const serverLocations = indexContractRefsInDir(
    rootDir,
    config.serverRoutesDir,
    config.serverRouteBinder,
    contractGroups,
    config.contractGroupSuffix
  );
  const endpointById = new Map<string, ApiEndpointContractItem>();
  const endpointByKey = new Map<string, ApiEndpointContractItem>();

  for (const [groupName, groupContracts] of Object.entries(config.contracts)) {
    for (const [contractName, contract] of Object.entries(groupContracts)) {
      if (!contract || typeof contract !== 'object' || !('path' in contract)) {
        continue;
      }

      const contractKey = `${groupName}.${contractName}`;
      const id = `${contract.method} ${contract.path}`;
      const location = serverLocations.get(contractKey);
      const nestedModels = new Map<string, ExpandedTypeModel>();

      const requestFields: TsPropertyField[] = [];
      const requestSchemas: RequestSchemaRef[] = [];
      const reqInputs: ReadonlyArray<readonly [RequestFieldSource, z.ZodType | undefined]> = [
        [RequestFieldSource.PARAMS, contract.params],
        [RequestFieldSource.QUERY, contract.query],
        [RequestFieldSource.BODY, contract.body],
      ];

      for (const [source, schema] of reqInputs) {
        if (!schema) {
          continue;
        }
        requestFields.push(
          ...extractZodFields(schema, nestedModels, false, namingIndex, config.resolveEnum, source)
        );
        const schemaName = namingIndex.getSchemaName(schema);
        requestSchemas.push({ source, schemaName, isInline: !schemaName });
      }

      const responseFields = extractZodFields(
        contract.response,
        nestedModels,
        true,
        namingIndex,
        config.resolveEnum
      );
      const successCodes =
        contract.successStatusCodes && contract.successStatusCodes.length > 0
          ? contract.successStatusCodes
          : [200];

      const item: ApiEndpointContractItem = {
        id,
        method: contract.method,
        path: contract.path,
        domain: contract.domain,
        status: ContractAlignmentStatus.SERVER_ONLY,
        server: {
          filePath: location?.filePath ?? config.serverRoutesDir,
          line: location?.line,
          description: contract.description,
          authPolicy: contract.auth,
          validationMode:
            requestSchemas.length > 0
              ? ServerValidationMode.ZOD_SCHEMA
              : ServerValidationMode.NO_INPUT,
          requestSchemas,
          responseZodSchemaName: contract.response
            ? namingIndex.getSchemaName(contract.response)
            : undefined,
          requestFields,
          responses: contract.response
            ? successCodes.map((statusCode) => ({ statusCode, fields: responseFields }))
            : [],
          errorStatusCodes: config.inferErrorCodes(contract),
        },
        clientCalls: [],
        nestedModels: Array.from(nestedModels.values()).sort((a, b) => a.tier - b.tier),
      };

      endpointById.set(id, item);
      endpointByKey.set(contractKey, item);
    }
  }

  for (const discovered of scanClientApiCalls(rootDir, config, contractGroups)) {
    const contracted = discovered.contractRefKey
      ? endpointByKey.get(discovered.contractRefKey)
      : undefined;

    if (contracted?.server) {
      contracted.clientCalls.push({
        ...discovered.info,
        method: contracted.method,
        path: contracted.path,
        zodSchemaName: contracted.server.responseZodSchemaName,
      });
      contracted.status = contracted.clientCalls.some((c) => c.hasSchemaDrift)
        ? ContractAlignmentStatus.SCHEMA_DRIFT
        : ContractAlignmentStatus.MATCHED;
      continue;
    }

    const fallbackId = `${discovered.info.method} ${discovered.info.path}`;
    const existing = endpointById.get(fallbackId);
    if (existing?.server) {
      const serverSchema = existing.server.responseZodSchemaName;
      const clientSchema = discovered.info.zodSchemaName;
      if (
        (serverSchema && clientSchema !== serverSchema) ||
        (!serverSchema && Boolean(clientSchema))
      ) {
        discovered.info.hasSchemaDrift = true;
        discovered.info.schemaDriftReason = `Client validates with ${clientSchema ?? 'no schema'}, server contracts ${serverSchema ?? 'no response schema'}`;
      }
      existing.clientCalls.push(discovered.info);
      existing.status = existing.clientCalls.some((c) => c.hasSchemaDrift)
        ? ContractAlignmentStatus.SCHEMA_DRIFT
        : ContractAlignmentStatus.MATCHED;
    } else {
      endpointById.set(fallbackId, {
        id: fallbackId,
        method: discovered.info.method,
        path: discovered.info.path,
        domain: config.classifyFallbackDomain(discovered.info.path),
        status: ContractAlignmentStatus.CLIENT_MISMATCH,
        clientCalls: [discovered.info],
        nestedModels: [],
      });
    }
  }

  const { statuses, methods } = config.sortOrder;
  const endpoints = Array.from(endpointById.values()).sort(
    (a, b) =>
      a.domain.localeCompare(b.domain) ||
      statuses[a.status] - statuses[b.status] ||
      methods[a.method] - methods[b.method] ||
      a.path.localeCompare(b.path)
  );

  return {
    endpoints,
    summary: {
      totalEndpoints: endpoints.length,
      matchedCount: endpoints.filter((e) => e.status === ContractAlignmentStatus.MATCHED).length,
      serverOnlyCount: endpoints.filter((e) => e.status === ContractAlignmentStatus.SERVER_ONLY).length,
      clientMismatchCount: endpoints.filter((e) => e.status === ContractAlignmentStatus.CLIENT_MISMATCH).length,
      schemaDriftCount: endpoints.filter((e) => e.status === ContractAlignmentStatus.SCHEMA_DRIFT).length,
      authProtectedCount: endpoints.filter(
        (e) => e.server?.authPolicy === EndpointAuthPolicy.REQUIRED
      ).length,
    },
    meta: {
      domainLabels: config.domainLabels,
      errorStatusMeta: config.errorStatusMeta,
    },
  };
}
