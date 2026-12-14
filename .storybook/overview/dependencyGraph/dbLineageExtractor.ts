import fs from 'node:fs';
import path from 'node:path';
import { getTableColumns, is } from 'drizzle-orm';
import { getTableConfig, PgTable } from 'drizzle-orm/pg-core';
import ts from 'typescript';
import { EndpointAuthPolicy, type ApiEndpointDomain, type HttpMethod } from '#storybook/overview/apiContractsTypes';
import {
  DbAccessMode,
  type DbEndpointLineage,
  type DbEndpointRepoCall,
  type DbForeignKeyRef,
  type DbLineagePayload,
  type DbMigrationInfo,
  type DbRepoInfo,
  type DbRepoMethodInfo,
  type DbTableAccess,
  type DbTableInfo,
} from '#storybook/overview/dbLineageTypes';
import * as dbSchema from '../../../server/db/schema';
import { API_CONTRACTS_CONFIG } from '../apiContractsConfig';

const READ_CALLS = new Set(['from', 'innerJoin', 'leftJoin', 'rightJoin', 'fullJoin']);
const WRITE_CALLS = new Set(['insert', 'update', 'delete']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'migrations', '__tests__']);

interface StoreCall {
  storeProp: string;
  methodName: string;
  viaHelper?: string;
}

interface RawRepoMethod {
  repoName: string;
  methodName: string;
  filePath: string;
  line: number;
  usesTransaction: boolean;
  directModes: Map<string, Set<DbAccessMode>>;
  callees: string[];
  subRepoCalls: Array<{ targetRepo: string; methodName: string }>;
}

const toPosix = (p: string): string => p.replace(/\\/g, '/');
const lineOf = (sf: ts.SourceFile, node: ts.Node): number =>
  sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1;
const parseTs = (absPath: string): ts.SourceFile =>
  ts.createSourceFile(path.basename(absPath), fs.readFileSync(absPath, 'utf-8'), ts.ScriptTarget.Latest, true);

function unwrap(expr: ts.Expression | undefined): ts.Expression | undefined {
  let cur = expr;
  while (cur && (ts.isParenthesizedExpression(cur) || ts.isAsExpression(cur))) {
    cur = cur.expression;
  }
  return cur;
}

function collectTsFiles(absDir: string, skip: ReadonlySet<string> = SKIP_DIRS): string[] {
  if (!fs.existsSync(absDir)) {
    return [];
  }
  const files: string[] = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const full = path.join(absDir, entry.name);
    if (entry.isDirectory()) {
      if (!skip.has(entry.name)) {
        files.push(...collectTsFiles(full, skip));
      }
    } else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      files.push(full);
    }
  }
  return files.sort();
}

function mergeAccess(
  map: Map<string, { modes: Set<DbAccessMode>; viaTransaction: boolean; viaAuth?: boolean }>,
  table: string,
  modes: Iterable<DbAccessMode>,
  viaTransaction: boolean,
  viaAuth?: boolean,
): void {
  const cur = map.get(table) ?? { modes: new Set<DbAccessMode>(), viaTransaction: false, viaAuth };
  for (const mode of modes) {
    cur.modes.add(mode);
  }
  if (viaTransaction) {
    cur.viaTransaction = true;
  }
  if (cur.viaAuth === true && viaAuth === false) {
    cur.viaAuth = false;
  } else if (cur.viaAuth === undefined && viaAuth !== undefined) {
    cur.viaAuth = viaAuth;
  }
  map.set(table, cur);
}

function serializeAccess(
  map: Map<string, { modes: Set<DbAccessMode>; viaTransaction: boolean; viaAuth?: boolean }>,
): DbTableAccess[] {
  return Array.from(map.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([table, info]) => ({
      table,
      modes: Array.from(info.modes).sort(),
      viaTransaction: info.viaTransaction,
      ...(info.viaAuth !== undefined ? { viaAuth: info.viaAuth } : {}),
    }));
}

/**
 * 1. Extract tables, columns, PK/IDENTITY, FKs, and indexes directly from Drizzle's `getTableConfig()`.
 */
function extractSchemaTables(rootDir: string): { tables: DbTableInfo[]; varToTable: Map<string, string> } {
  const schemaRel = 'server/db/schema.ts';
  const schemaLines = fs.existsSync(path.join(rootDir, schemaRel))
    ? fs.readFileSync(path.join(rootDir, schemaRel), 'utf-8').split('\n')
    : [];
  const varToTable = new Map<string, string>();
  const tables: DbTableInfo[] = [];

  for (const [exportName, exported] of Object.entries(dbSchema)) {
    if (!is(exported, PgTable)) {
      continue;
    }
    const cfg = getTableConfig(exported);
    const tsCols = getTableColumns(exported);
    const sqlToTsProp = new Map(Object.entries(tsCols).map(([tsProp, col]) => [col.name, tsProp]));
    const compositePrimaryKey = cfg.primaryKeys.flatMap((pk) => pk.columns.map((c) => c.name));
    const compositePkSet = new Set(compositePrimaryKey);

    const fkByCol = new Map<string, DbForeignKeyRef>();
    for (const fk of cfg.foreignKeys) {
      const ref = fk.reference();
      const targetTable = getTableConfig(ref.foreignTable).name;
      ref.columns.forEach((col, i) => {
        fkByCol.set(col.name, {
          targetTable,
          targetColumn: ref.foreignColumns[i]?.name ?? '',
          ...(fk.onDelete ? { onDelete: fk.onDelete } : {}),
        });
      });
    }

    const lineIdx = schemaLines.findIndex((line) => line.includes(`export const ${exportName}`));
    varToTable.set(exportName, cfg.name);
    tables.push({
      name: cfg.name,
      exportName,
      filePath: schemaRel,
      line: lineIdx >= 0 ? lineIdx + 1 : 1,
      compositePrimaryKey,
      indexes: cfg.indexes.map((idx) => ({
        name: idx.config.name ?? '',
        columns: idx.config.columns.map((c) => ('name' in c ? String(c.name) : '')).filter(Boolean),
      })),
      columns: cfg.columns.map((col) => {
        const isPrimaryKey = col.primary || compositePkSet.has(col.name);
        const ref = fkByCol.get(col.name);
        return {
          name: col.name,
          tsProperty: sqlToTsProp.get(col.name) ?? col.name,
          sqlType: col.getSQLType(),
          isPrimaryKey,
          isIdentity: col.generatedIdentity !== undefined,
          isNotNull: col.notNull || isPrimaryKey,
          isUnique: col.isUnique,
          hasDefault: col.hasDefault,
          ...(ref ? { references: ref } : {}),
        };
      }),
    });
  }

  return { tables, varToTable };
}

/**
 * 2. Map `PostgresPersistenceStore` properties (`users`, `sessions`, `activities`) to their repository classes.
 */
function extractStoreProps(rootDir: string): Map<string, string> {
  const map = new Map<string, string>();
  const absPath = path.join(rootDir, 'server/db/postgresAdapter.ts');
  if (!fs.existsSync(absPath)) {
    return map;
  }
  for (const stmt of parseTs(absPath).statements) {
    if (!ts.isClassDeclaration(stmt) || stmt.name?.text !== 'PostgresPersistenceStore') {
      continue;
    }
    for (const m of stmt.members) {
      if (
        ts.isPropertyDeclaration(m) &&
        ts.isIdentifier(m.name) &&
        m.type &&
        ts.isTypeReferenceNode(m.type) &&
        ts.isIdentifier(m.type.typeName)
      ) {
        map.set(m.name.text, m.type.typeName.text);
      }
    }
  }
  return map;
}

/**
 * 3. Trace Drizzle table reads/writes/transactions across `server/db/repositories/*.ts`.
 */
function extractRepositories(
  rootDir: string,
  varToTable: ReadonlyMap<string, string>,
  storeProps: ReadonlyMap<string, string>,
): { repositories: DbRepoInfo[]; resolveStoreMethod: (storeProp: string, methodName: string) => DbRepoMethodInfo[] } {
  const rawMethods = new Map<string, RawRepoMethod>();
  const classFiles = new Map<string, string>();
  const subRepoProps = new Map<string, Map<string, string>>();
  const facadeClasses = new Set<string>();

  for (const absPath of collectTsFiles(path.join(rootDir, 'server/db/repositories'))) {
    const relPath = toPosix(path.relative(rootDir, absPath));
    const sf = parseTs(absPath);

    for (const stmt of sf.statements) {
      if (!ts.isClassDeclaration(stmt) || !stmt.name) {
        continue;
      }
      const className = stmt.name.text;
      classFiles.set(className, relPath);
      const subMap = new Map<string, string>();
      subRepoProps.set(className, subMap);

      for (const m of stmt.members) {
        if (
          ts.isPropertyDeclaration(m) &&
          ts.isIdentifier(m.name) &&
          m.type &&
          ts.isTypeReferenceNode(m.type) &&
          ts.isIdentifier(m.type.typeName) &&
          m.type.typeName.text.endsWith('Repository')
        ) {
          subMap.set(m.name.text, m.type.typeName.text);
        }
      }
      if (subMap.size > 0) {
        facadeClasses.add(className);
      }

      for (const m of stmt.members) {
        if (!ts.isMethodDeclaration(m) || !ts.isIdentifier(m.name) || !m.body) {
          continue;
        }
        const methodName = m.name.text;
        const directModes = new Map<string, Set<DbAccessMode>>();
        const callees: string[] = [];
        const subRepoCalls: Array<{ targetRepo: string; methodName: string }> = [];
        let usesTransaction = false;

        const walk = (node: ts.Node): void => {
          if (ts.isCallExpression(node)) {
            const callee = unwrap(node.expression);
            if (callee && ts.isPropertyAccessExpression(callee)) {
              const fn = callee.name.text;
              if (fn === 'transaction') {
                usesTransaction = true;
              }
              if (READ_CALLS.has(fn) || WRITE_CALLS.has(fn)) {
                const arg0 = unwrap(node.arguments[0]);
                const tableName = arg0 && ts.isIdentifier(arg0) ? varToTable.get(arg0.text) : undefined;
                if (tableName) {
                  const set = directModes.get(tableName) ?? new Set<DbAccessMode>();
                  set.add(WRITE_CALLS.has(fn) ? DbAccessMode.WRITE : DbAccessMode.READ);
                  directModes.set(tableName, set);
                }
              }
              const owner = unwrap(callee.expression);
              if (
                owner &&
                ts.isPropertyAccessExpression(owner) &&
                owner.expression.kind === ts.SyntaxKind.ThisKeyword
              ) {
                const targetRepo = subMap.get(owner.name.text);
                if (targetRepo) {
                  subRepoCalls.push({ targetRepo, methodName: fn });
                  callees.push(`${targetRepo}.${fn}`);
                }
              } else if (owner?.kind === ts.SyntaxKind.ThisKeyword && fn !== methodName) {
                callees.push(`${className}.${fn}`);
              }
            }
          }
          ts.forEachChild(node, walk);
        };
        walk(m.body);

        rawMethods.set(`${className}.${methodName}`, {
          repoName: className,
          methodName,
          filePath: relPath,
          line: lineOf(sf, m),
          usesTransaction,
          directModes,
          callees,
          subRepoCalls,
        });
      }
    }
  }

  // Propagate table touches + transactions in-place across same-class and facade delegations
  for (let pass = 0, changed = true; pass < 6 && changed; pass++) {
    changed = false;
    for (const raw of rawMethods.values()) {
      for (const calleeKey of raw.callees) {
        const callee = rawMethods.get(calleeKey);
        if (!callee) {
          continue;
        }
        for (const [tbl, modes] of callee.directModes.entries()) {
          const set = raw.directModes.get(tbl) ?? new Set<DbAccessMode>();
          const before = set.size;
          modes.forEach((mode) => set.add(mode));
          if (set.size > before) {
            changed = true;
          }
          raw.directModes.set(tbl, set);
        }
        if (callee.usesTransaction && !raw.usesTransaction) {
          raw.usesTransaction = true;
          changed = true;
        }
      }
    }
  }

  const classToStoreProp = new Map<string, string>();
  for (const [prop, cls] of storeProps.entries()) {
    classToStoreProp.set(cls, prop);
    subRepoProps.get(cls)?.forEach((subCls) => classToStoreProp.set(subCls, prop));
  }

  const methodsByRepo = new Map<string, DbRepoMethodInfo[]>();
  const methodById = new Map<string, DbRepoMethodInfo>();

  for (const [key, raw] of rawMethods.entries()) {
    if (facadeClasses.has(raw.repoName) || raw.directModes.size === 0) {
      continue;
    }
    const access = new Map<string, { modes: Set<DbAccessMode>; viaTransaction: boolean }>();
    raw.directModes.forEach((modes, tbl) => mergeAccess(access, tbl, modes, raw.usesTransaction));

    const info: DbRepoMethodInfo = {
      id: key,
      repoName: raw.repoName,
      methodName: raw.methodName,
      filePath: raw.filePath,
      line: raw.line,
      usesTransaction: raw.usesTransaction,
      tables: serializeAccess(access),
    };
    methodById.set(key, info);
    methodsByRepo.set(raw.repoName, [...(methodsByRepo.get(raw.repoName) ?? []), info]);
  }

  const repositories: DbRepoInfo[] = Array.from(methodsByRepo.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([repoName, methods]) => {
      const repoAccess = new Map<string, { modes: Set<DbAccessMode>; viaTransaction: boolean }>();
      methods.forEach((m) => m.tables.forEach((t) => mergeAccess(repoAccess, t.table, t.modes, t.viaTransaction)));
      return {
        name: repoName,
        storeProperty: classToStoreProp.get(repoName) ?? repoName,
        filePath: classFiles.get(repoName) ?? '',
        methods: methods.sort((a, b) => a.line - b.line),
        tables: serializeAccess(repoAccess),
      };
    });

  const resolveStoreMethod = (storeProp: string, methodName: string): DbRepoMethodInfo[] => {
    const cls = storeProps.get(storeProp);
    if (!cls) {
      return [];
    }
    const direct = methodById.get(`${cls}.${methodName}`);
    if (direct) {
      return [direct];
    }
    return (rawMethods.get(`${cls}.${methodName}`)?.subRepoCalls ?? [])
      .map((c) => methodById.get(`${c.targetRepo}.${c.methodName}`))
      .filter((m): m is DbRepoMethodInfo => m !== undefined);
  };

  return { repositories, resolveStoreMethod };
}

function collectStoreCalls(
  root: ts.Node,
  validProps: ReadonlySet<string>,
): { calls: StoreCall[]; idents: Set<string> } {
  const aliases = new Set<string>();
  const destructured = new Map<string, string>();
  const calls: StoreCall[] = [];
  const idents = new Set<string>();

  const walk = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      ts.isIdentifier(node.initializer.expression) &&
      node.initializer.expression.text === 'getStore'
    ) {
      if (ts.isIdentifier(node.name)) {
        aliases.add(node.name.text);
      } else if (ts.isObjectBindingPattern(node.name)) {
        for (const el of node.name.elements) {
          if (ts.isIdentifier(el.name)) {
            const prop = el.propertyName && ts.isIdentifier(el.propertyName) ? el.propertyName.text : el.name.text;
            if (validProps.has(prop)) {
              destructured.set(el.name.text, prop);
            }
          }
        }
      }
    }

    if (ts.isCallExpression(node)) {
      const callee = unwrap(node.expression);
      if (callee && ts.isIdentifier(callee)) {
        idents.add(callee.text);
      } else if (callee && ts.isPropertyAccessExpression(callee)) {
        const methodName = callee.name.text;
        const owner = unwrap(callee.expression);
        if (owner && ts.isPropertyAccessExpression(owner) && validProps.has(owner.name.text)) {
          const base = unwrap(owner.expression);
          const isGetStore =
            base &&
            ts.isCallExpression(base) &&
            ts.isIdentifier(base.expression) &&
            base.expression.text === 'getStore';
          if (isGetStore || (base && ts.isIdentifier(base) && aliases.has(base.text))) {
            calls.push({ storeProp: owner.name.text, methodName });
          }
        } else if (owner && ts.isIdentifier(owner) && destructured.has(owner.text)) {
          calls.push({ storeProp: destructured.get(owner.text)!, methodName });
        }
      }
    }
    ts.forEachChild(node, walk);
  };
  walk(root);
  return { calls, idents };
}

function buildImportMap(sf: ts.SourceFile, absPath: string, rootDir: string): Map<string, string> {
  const map = new Map<string, string>();
  const dir = path.dirname(absPath);
  for (const stmt of sf.statements) {
    if (
      !ts.isImportDeclaration(stmt) ||
      !ts.isStringLiteralLike(stmt.moduleSpecifier) ||
      !stmt.moduleSpecifier.text.startsWith('.')
    ) {
      continue;
    }
    const base = path.resolve(dir, stmt.moduleSpecifier.text);
    let target: string | undefined;
    if (fs.existsSync(`${base}.ts`)) {
      target = `${base}.ts`;
    } else if (fs.existsSync(path.join(base, 'index.ts'))) {
      target = path.join(base, 'index.ts');
    }
    const bindings = stmt.importClause?.namedBindings;
    if (!target || !bindings || !ts.isNamedImports(bindings)) {
      continue;
    }
    const rel = toPosix(path.relative(rootDir, target));
    for (const el of bindings.elements) {
      map.set(el.name.text, `${rel}#${el.propertyName ? el.propertyName.text : el.name.text}`);
    }
  }
  return map;
}

/**
 * 4. Index server helper functions (e.g. `server/auth.ts`, `server/services/*.ts`) that call `getStore()`.
 */
function indexServerHelpers(rootDir: string, validProps: ReadonlySet<string>): Map<string, StoreCall[]> {
  const entries = new Map<string, { fnName: string; calls: StoreCall[]; callees: string[] }>();

  for (const absPath of collectTsFiles(path.join(rootDir, 'server'), new Set([...SKIP_DIRS, 'db', 'routes']))) {
    const rel = toPosix(path.relative(rootDir, absPath));
    const sf = parseTs(absPath);
    const imports = buildImportMap(sf, absPath, rootDir);

    const register = (fnName: string, body: ts.Node) => {
      const { calls, idents } = collectStoreCalls(body, validProps);
      entries.set(`${rel}#${fnName}`, {
        fnName,
        calls: calls.map((c) => ({ ...c, viaHelper: fnName })),
        callees: Array.from(idents).map((id) => imports.get(id) ?? `${rel}#${id}`),
      });
    };

    for (const stmt of sf.statements) {
      if (ts.isFunctionDeclaration(stmt) && stmt.name && stmt.body) {
        register(stmt.name.text, stmt.body);
      } else if (ts.isVariableStatement(stmt)) {
        for (const d of stmt.declarationList.declarations) {
          const init = ts.isIdentifier(d.name) ? unwrap(d.initializer) : undefined;
          if (init && (ts.isArrowFunction(init) || ts.isFunctionExpression(init))) {
            register(d.name.text, init.body);
          }
        }
      }
    }
  }

  for (let pass = 0, changed = true; pass < 5 && changed; pass++) {
    changed = false;
    for (const entry of entries.values()) {
      const seen = new Set(entry.calls.map((c) => `${c.storeProp}.${c.methodName}`));
      for (const calleeKey of entry.callees) {
        for (const c of entries.get(calleeKey)?.calls ?? []) {
          const sig = `${c.storeProp}.${c.methodName}`;
          if (!seen.has(sig)) {
            seen.add(sig);
            entry.calls.push({ ...c, viaHelper: entry.fnName });
            changed = true;
          }
        }
      }
    }
  }

  return new Map(Array.from(entries.entries()).map(([k, v]) => [k, v.calls]));
}

/**
 * 5. Trace `bindContractRoute(...)` handlers in `server/routes/*.ts` using `API_CONTRACTS_CONFIG.contracts`.
 */
function extractEndpoints(
  rootDir: string,
  validProps: ReadonlySet<string>,
  helpers: ReadonlyMap<string, StoreCall[]>,
  resolveStoreMethod: (storeProp: string, methodName: string) => DbRepoMethodInfo[],
): DbEndpointLineage[] {
  const contractsByGroup = API_CONTRACTS_CONFIG.contracts as Record<
    string,
    Record<string, { method: HttpMethod; path: string; domain: ApiEndpointDomain; auth?: EndpointAuthPolicy }>
  >;
  const suffix = API_CONTRACTS_CONFIG.contractGroupSuffix;
  const authCalls = helpers.get('server/auth.ts#getAuthenticatedUser') ?? [];
  const endpoints: DbEndpointLineage[] = [];

  for (const absPath of collectTsFiles(path.join(rootDir, API_CONTRACTS_CONFIG.serverRoutesDir))) {
    const rel = toPosix(path.relative(rootDir, absPath));
    const sf = parseTs(absPath);
    const imports = buildImportMap(sf, absPath, rootDir);

    const walk = (node: ts.Node): void => {
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === API_CONTRACTS_CONFIG.serverRouteBinder
      ) {
        const contractArg = unwrap(node.arguments[1]);
        const handlerArg = unwrap(node.arguments[2]);
        if (
          contractArg &&
          ts.isPropertyAccessExpression(contractArg) &&
          ts.isIdentifier(contractArg.expression) &&
          contractArg.expression.text.endsWith(suffix)
        ) {
          const group = contractArg.expression.text.slice(0, -suffix.length);
          const contract = contractsByGroup[group]?.[contractArg.name.text];
          if (contract && handlerArg) {
            const { calls, idents } = collectStoreCalls(handlerArg, validProps);
            const repoCalls = new Map<string, DbEndpointRepoCall>();
            const tableAccess = new Map<
              string,
              { modes: Set<DbAccessMode>; viaTransaction: boolean; viaAuth?: boolean }
            >();

            const record = (call: StoreCall, viaAuth: boolean) => {
              for (const m of resolveStoreMethod(call.storeProp, call.methodName)) {
                const prev = repoCalls.get(m.id);
                if (!prev || (prev.viaAuth && !viaAuth)) {
                  repoCalls.set(m.id, {
                    repoName: m.repoName,
                    methodName: m.methodName,
                    methodId: m.id,
                    viaAuth,
                    ...(call.viaHelper ? { viaHelper: call.viaHelper } : {}),
                  });
                }
                m.tables.forEach((t) => mergeAccess(tableAccess, t.table, t.modes, t.viaTransaction, viaAuth));
              }
            };

            calls.forEach((c) => record(c, false));
            idents.forEach((id) => helpers.get(imports.get(id) ?? '')?.forEach((c) => record(c, false)));

            const authPolicy = contract.auth ?? EndpointAuthPolicy.PUBLIC;
            if (authPolicy === EndpointAuthPolicy.REQUIRED || authPolicy === EndpointAuthPolicy.OPTIONAL) {
              authCalls.forEach((c) => record(c, true));
            }

            endpoints.push({
              id: `${contract.method} ${contract.path}`,
              method: contract.method,
              path: contract.path,
              domain: contract.domain,
              authPolicy,
              filePath: rel,
              line: lineOf(sf, node),
              repoCalls: Array.from(repoCalls.values()).sort((a, b) => a.methodId.localeCompare(b.methodId)),
              tables: serializeAccess(tableAccess),
            });
          }
        }
      }
      ts.forEachChild(node, walk);
    };
    walk(sf);
  }

  return endpoints.sort(
    (a, b) => a.domain.localeCompare(b.domain) || a.path.localeCompare(b.path) || a.method.localeCompare(b.method),
  );
}

function readMigrations(rootDir: string): DbMigrationInfo[] {
  const journalPath = path.join(rootDir, 'server/db/migrations/meta/_journal.json');
  if (!fs.existsSync(journalPath)) {
    return [];
  }
  const parsed = JSON.parse(fs.readFileSync(journalPath, 'utf-8')) as { entries?: DbMigrationInfo[] };
  return (parsed.entries ?? []).map(({ idx, tag, when }) => ({ idx, tag, when }));
}

/**
 * Builds the Database → Repository → API Endpoint lineage payload using Drizzle's
 * `getTableConfig()`, `API_CONTRACTS_CONFIG`, and lightweight TypeScript AST call tracing.
 */
export function buildDbLineagePayload(rootDir: string): DbLineagePayload {
  const { tables, varToTable } = extractSchemaTables(rootDir);
  const storeProps = extractStoreProps(rootDir);
  const validProps = new Set(storeProps.keys());

  const { repositories, resolveStoreMethod } = extractRepositories(rootDir, varToTable, storeProps);
  const helpers = indexServerHelpers(rootDir, validProps);
  const endpoints = extractEndpoints(rootDir, validProps, helpers, resolveStoreMethod);
  const migrations = readMigrations(rootDir);

  const referenced = new Set(repositories.flatMap((r) => r.tables.map((t) => t.table)));
  const orphanTables = tables.map((t) => t.name).filter((name) => !referenced.has(name));

  return {
    tables,
    repositories,
    endpoints,
    migrations,
    summary: {
      tablesCount: tables.length,
      reposCount: repositories.length,
      repoMethodsCount: repositories.reduce((sum, r) => sum + r.methods.length, 0),
      endpointsCount: endpoints.length,
      endpointsWithDirectDbCount: endpoints.filter((ep) => ep.tables.some((t) => t.viaAuth !== true)).length,
      migrationsCount: migrations.length,
      orphanTablesCount: orphanTables.length,
      orphanTables,
    },
  };
}
