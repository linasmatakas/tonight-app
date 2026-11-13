import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Plugin, ViteDevServer } from 'vite';
import type { ApiContractsPayload } from '#storybook/overview/apiContractsTypes';
import type { SrcDependencyGraphPayload } from '#storybook/overview/dependencyGraphTypes';
import { buildApiContractsPayload } from './dependencyGraph/apiContractsExtractor';
import { buildSrcDependencyGraph } from './dependencyGraph/graphBuilder';

const execFileAsync = promisify(execFile);

const VIRTUAL_GRAPH_ID = 'virtual:dependency-graph';
const RESOLVED_VIRTUAL_GRAPH_ID = '\0' + VIRTUAL_GRAPH_ID;

const VIRTUAL_CONTRACTS_ID = 'virtual:api-contracts';
const RESOLVED_VIRTUAL_CONTRACTS_ID = '\0' + VIRTUAL_CONTRACTS_ID;

async function extractFreshContractsSubprocess(rootDir: string): Promise<ApiContractsPayload> {
  const cliPath = path.join(rootDir, '.storybook/overview/dependencyGraph/extractContractsCli.ts');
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

export function dependencyGraphPlugin(): Plugin {
  let cachedGraphPayload: SrcDependencyGraphPayload | undefined;
  let cachedContractsPayload: ApiContractsPayload | undefined;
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
      return undefined;
    },
    async load(id) {
      if (id === RESOLVED_VIRTUAL_GRAPH_ID) {
        if (!cachedGraphPayload) {
          cachedGraphPayload = await buildSrcDependencyGraph(process.cwd());
        }
        return `export default ${JSON.stringify(cachedGraphPayload)};`;
      }
      if (id === RESOLVED_VIRTUAL_CONTRACTS_ID) {
        if (!cachedContractsPayload) {
          if (needsFreshContractsReload) {
            cachedContractsPayload = await extractFreshContractsSubprocess(process.cwd());
            needsFreshContractsReload = false;
          } else {
            cachedContractsPayload = await buildApiContractsPayload(process.cwd());
          }
        }
        return `export default ${JSON.stringify(cachedContractsPayload)};`;
      }
      return undefined;
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.split(path.sep).join('/');
      const needsContractsSubprocessReload =
        normalized.includes('/src/schemas/') || normalized.includes('/src/types/');
      const isRelevantSource =
        needsContractsSubprocessReload ||
        normalized.includes('/server/') ||
        normalized.includes('/src/');

      if (isRelevantSource) {
        cachedGraphPayload = undefined;
        cachedContractsPayload = undefined;
        if (needsContractsSubprocessReload) {
          needsFreshContractsReload = true;
        }
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_GRAPH_ID);
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_CONTRACTS_ID);
        server.ws.send({ type: 'full-reload' });
      }
    },
  };
}
