import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Plugin, ViteDevServer } from 'vite';
import type {
  ApiContractsPayload,
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
} from '#storybook/overview/apiContractsTypes';
import type {
  DependencyTier,
  SrcDependencyGraphPayload,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import type { KnipAuditPayload } from '#storybook/overview/knipTypes';
import { buildApiContractsPayload } from './dependencyGraph/apiContractsExtractor';
import { buildSrcDependencyGraph } from './dependencyGraph/graphBuilder';
import { buildKnipAuditPayload } from './dependencyGraph/knipExtractor';
import type { OverviewGraphPluginOptions } from './dependencyGraph/types';

const execFileAsync = promisify(execFile);

const VIRTUAL_GRAPH_ID = 'virtual:dependency-graph';
const RESOLVED_VIRTUAL_GRAPH_ID = '\0' + VIRTUAL_GRAPH_ID;

const VIRTUAL_CONTRACTS_ID = 'virtual:api-contracts';
const RESOLVED_VIRTUAL_CONTRACTS_ID = '\0' + VIRTUAL_CONTRACTS_ID;

const VIRTUAL_KNIP_ID = 'virtual:knip-report';
const RESOLVED_VIRTUAL_KNIP_ID = '\0' + VIRTUAL_KNIP_ID;

async function extractFreshContractsSubprocess(
  rootDir: string,
  contractsCliPath: string
): Promise<ApiContractsPayload> {
  const cliPath = path.join(rootDir, contractsCliPath);
  const tsxBin = path.join(rootDir, 'node_modules/.bin/tsx');
  const { stdout } = await execFileAsync(tsxBin, [cliPath], {
    cwd: rootDir,
    maxBuffer: 10 * 1024 * 1024,
  });
  return JSON.parse(stdout) as ApiContractsPayload;
}

function invalidateVirtualModule(server: ViteDevServer, resolvedId: string): void {
  const mod = server.moduleGraph.getModuleById(resolvedId);
  if (mod) {
    server.moduleGraph.invalidateModule(mod);
  }
}

export function dependencyGraphPlugin(
  options: OverviewGraphPluginOptions<
    SrcLayerCategory,
    DependencyTier,
    ApiEndpointDomain,
    HttpMethod,
    ContractAlignmentStatus,
    EndpointAuthPolicy
  >
): Plugin {
  let cachedGraphPayload: SrcDependencyGraphPayload | undefined;
  let cachedContractsPayload: ApiContractsPayload | undefined;
  let cachedKnipPayload: KnipAuditPayload | undefined;
  let needsFreshContractsReload = false;

  return {
    name: 'vite-plugin-src-dependency-graph',
    resolveId(id) {
      if (id === VIRTUAL_GRAPH_ID) {
        return RESOLVED_VIRTUAL_GRAPH_ID;
      }
      if (id === VIRTUAL_CONTRACTS_ID) {
        return RESOLVED_VIRTUAL_CONTRACTS_ID;
      }
      if (id === VIRTUAL_KNIP_ID) {
        return RESOLVED_VIRTUAL_KNIP_ID;
      }
      return undefined;
    },
    async load(id) {
      if (id === RESOLVED_VIRTUAL_GRAPH_ID) {
        if (!cachedGraphPayload) {
          cachedGraphPayload = await buildSrcDependencyGraph(
            process.cwd(),
            options.dependencyGraph
          );
        }
        return `export default ${JSON.stringify(cachedGraphPayload)};`;
      }
      if (id === RESOLVED_VIRTUAL_CONTRACTS_ID) {
        if (!cachedContractsPayload) {
          if (needsFreshContractsReload) {
            cachedContractsPayload = await extractFreshContractsSubprocess(
              process.cwd(),
              options.contractsCliPath
            );
            needsFreshContractsReload = false;
          } else {
            cachedContractsPayload = await buildApiContractsPayload(
              process.cwd(),
              options.apiContracts
            );
          }
        }
        return `export default ${JSON.stringify(cachedContractsPayload)};`;
      }
      if (id === RESOLVED_VIRTUAL_KNIP_ID) {
        if (!cachedKnipPayload) {
          cachedKnipPayload = await buildKnipAuditPayload(
            process.cwd(),
            options.dependencyGraph
          );
        }
        return `export default ${JSON.stringify(cachedKnipPayload)};`;
      }
      return undefined;
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.split(path.sep).join('/');
      const needsContractsSubprocessReload =
        options.watchPaths.contractsReloadSubstrings.some((segment) =>
          normalized.includes(segment)
        );
      const isKnipConfigChange =
        normalized.endsWith('/package.json') ||
        normalized.endsWith('/knip.json');
      const isRelevantSource =
        needsContractsSubprocessReload ||
        options.watchPaths.sourceSubstrings.some((segment) =>
          normalized.includes(segment)
        );

      if (isRelevantSource || isKnipConfigChange) {
        cachedKnipPayload = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_KNIP_ID);
      }

      if (isRelevantSource) {
        cachedGraphPayload = undefined;
        cachedContractsPayload = undefined;
        if (needsContractsSubprocessReload) {
          needsFreshContractsReload = true;
        }
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_GRAPH_ID);
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_CONTRACTS_ID);
      }

      if (isRelevantSource || isKnipConfigChange) {
        server.ws.send({ type: 'full-reload' });
      }
    },
  };
}
