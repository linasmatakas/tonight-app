import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Plugin, ViteDevServer } from 'vite';
import type {
  ApiEndpointDomain,
  ContractAlignmentStatus,
  EndpointAuthPolicy,
  HttpMethod,
} from '#storybook/overview/apiContractsTypes';
import type {
  DependencyTier,
  SrcLayerCategory,
} from '#storybook/overview/dependencyGraphTypes';
import { start, stop } from '../../build-metrics/metricsHelper';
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
): Promise<string> {
  const cliPath = path.join(rootDir, contractsCliPath);
  const tsxBin = path.join(rootDir, 'node_modules/.bin/tsx');
  const { stdout } = await execFileAsync(tsxBin, [cliPath], {
    cwd: rootDir,
    maxBuffer: 10 * 1024 * 1024,
  });
  return stdout;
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
  let graphModulePromise: Promise<string> | undefined;
  let contractsModulePromise: Promise<string> | undefined;
  let knipModulePromise: Promise<string> | undefined;
  let isStorybookBuild = false;
  let needsFreshContractsReload = false;

  const timedModule = (key: string, computeSerialized: () => Promise<string>): Promise<string> => {
    start(key);
    return computeSerialized().then((serialized) => {
      stop(key, Buffer.byteLength(serialized, 'utf8'));
      return `export default ${serialized};`;
    });
  };

  const getGraphModule = (): Promise<string> => {
    if (!graphModulePromise) {
      graphModulePromise = timedModule('dependencyGraph', async () =>
        JSON.stringify(
          await buildSrcDependencyGraph(process.cwd(), options.dependencyGraph)
        )
      );
    }
    return graphModulePromise;
  };

  const getContractsModule = (): Promise<string> => {
    if (!contractsModulePromise) {
      contractsModulePromise = timedModule('apiContracts', async () => {
        if (needsFreshContractsReload) {
          needsFreshContractsReload = false;
          return extractFreshContractsSubprocess(process.cwd(), options.contractsCliPath);
        }
        return JSON.stringify(
          await buildApiContractsPayload(process.cwd(), options.apiContracts)
        );
      });
    }
    return contractsModulePromise;
  };

  const getKnipModule = (): Promise<string> => {
    if (!knipModulePromise) {
      knipModulePromise = timedModule('knipReport', async () =>
        JSON.stringify(await buildKnipAuditPayload(process.cwd()))
      );
    }
    return knipModulePromise;
  };

  return {
    name: 'vite-plugin-src-dependency-graph',
    configResolved(config) {
      isStorybookBuild = config.command === 'build' && !process.env.VITEST;
    },
    buildStart() {
      if (isStorybookBuild) {
        void getKnipModule();
      }
    },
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
        return getGraphModule();
      }
      if (id === RESOLVED_VIRTUAL_CONTRACTS_ID) {
        return getContractsModule();
      }
      if (id === RESOLVED_VIRTUAL_KNIP_ID) {
        return getKnipModule();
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
        knipModulePromise = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_KNIP_ID);
      }

      if (isRelevantSource) {
        graphModulePromise = undefined;
        contractsModulePromise = undefined;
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
