import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import type { Plugin, ViteDevServer } from 'vite';
import { startTimer, stopTimer } from '../../build-metrics/metricsHelper.ts';
import { scrapeThemeSources } from '../../src/stories/overview/themeOverview/themeTokensParser.ts';
import { buildSrcDependencyGraph } from './dependencyGraph/graphBuilder.ts';
import { buildKnipAuditPayload } from './dependencyGraph/knipExtractor.ts';
import { DEPENDENCY_GRAPH_CONFIG } from './dependencyGraphConfig.ts';
import { buildUiArgTypesMeta } from './uiArgTypesExtractor.ts';

const execFileAsync = promisify(execFile);

const VIRTUAL_GRAPH_ID = 'virtual:dependency-graph';
const RESOLVED_VIRTUAL_GRAPH_ID = '\0' + VIRTUAL_GRAPH_ID;

const VIRTUAL_CONTRACTS_ID = 'virtual:api-contracts';
const RESOLVED_VIRTUAL_CONTRACTS_ID = '\0' + VIRTUAL_CONTRACTS_ID;

const VIRTUAL_KNIP_ID = 'virtual:knip-report';
const RESOLVED_VIRTUAL_KNIP_ID = '\0' + VIRTUAL_KNIP_ID;

const VIRTUAL_UI_ARGTYPES_ID = 'virtual:ui-argtypes-meta';
const RESOLVED_VIRTUAL_UI_ARGTYPES_ID = '\0' + VIRTUAL_UI_ARGTYPES_ID;

const VIRTUAL_THEME_TOKENS_ID = 'virtual:theme-tokens';
const RESOLVED_VIRTUAL_THEME_TOKENS_ID = '\0' + VIRTUAL_THEME_TOKENS_ID;

const VIRTUAL_DB_LINEAGE_ID = 'virtual:db-lineage';
const RESOLVED_VIRTUAL_DB_LINEAGE_ID = '\0' + VIRTUAL_DB_LINEAGE_ID;

const CONTRACTS_CLI_PATH = '.storybook/overview/dependencyGraph/extractContractsCli.ts';
const DB_LINEAGE_CLI_PATH = '.storybook/overview/dependencyGraph/extractDbLineageCli.ts';
const TSX_CLI_PATH = 'node_modules/tsx/dist/cli.mjs';
const CONTRACTS_RELOAD_SUBSTRINGS = ['/src/schemas/', '/src/types/'] as const;
const UI_ARGTYPES_RELOAD_SUBSTRINGS = ['/src/ui/', '/src/types/'] as const;
const THEME_TOKENS_RELOAD_SUBSTRINGS = ['/src/styles/theme.css', '/src/styles/neon.css'] as const;
const SOURCE_WATCH_SUBSTRINGS = ['/server/', '/src/'] as const;

async function extractFreshSubprocess(rootDir: string, cliRelPath: string): Promise<string> {
  const cliPath = path.join(rootDir, cliRelPath);
  const tsxCliPath = path.join(rootDir, TSX_CLI_PATH);
  const { stdout } = await execFileAsync(process.execPath, [tsxCliPath, cliPath], {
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

/**
 * Vite plugin providing the Storybook Overview virtual modules:
 * - `virtual:dependency-graph`
 * - `virtual:api-contracts`
 * - `virtual:knip-report`
 */
export function projectOverviewPlugin(): Plugin {
  let graphModulePromise: Promise<string> | undefined;
  let contractsModulePromise: Promise<string> | undefined;
  let knipModulePromise: Promise<string> | undefined;
  let uiArgTypesModulePromise: Promise<string> | undefined;
  let themeTokensModulePromise: Promise<string> | undefined;
  let dbLineageModulePromise: Promise<string> | undefined;
  let isStorybookBuild = false;

  const timedModule = (key: string, computeSerialized: () => Promise<string>): Promise<string> => {
    startTimer(key);
    return computeSerialized().then((serialized) => {
      stopTimer(key, Buffer.byteLength(serialized, 'utf8'));
      return `export default ${serialized};`;
    });
  };

  const getGraphModule = (): Promise<string> => {
    if (!graphModulePromise) {
      graphModulePromise = timedModule('dependencyGraph', async () =>
        JSON.stringify(await buildSrcDependencyGraph(process.cwd(), DEPENDENCY_GRAPH_CONFIG)),
      );
    }
    return graphModulePromise;
  };

  const getContractsModule = (): Promise<string> => {
    if (!contractsModulePromise) {
      contractsModulePromise = timedModule('apiContracts', () =>
        extractFreshSubprocess(process.cwd(), CONTRACTS_CLI_PATH),
      );
    }
    return contractsModulePromise;
  };

  const getKnipModule = (): Promise<string> => {
    if (!knipModulePromise) {
      knipModulePromise = timedModule('knipReport', async () =>
        JSON.stringify(await buildKnipAuditPayload(process.cwd())),
      );
    }
    return knipModulePromise;
  };

  const getUiArgTypesModule = (): Promise<string> => {
    if (!uiArgTypesModulePromise) {
      uiArgTypesModulePromise = timedModule('uiArgTypesMeta', async () =>
        JSON.stringify(buildUiArgTypesMeta(process.cwd())),
      );
    }
    return uiArgTypesModulePromise;
  };

  const getThemeTokensModule = (): Promise<string> => {
    if (!themeTokensModulePromise) {
      themeTokensModulePromise = timedModule('themeTokens', async () => {
        const rootDir = process.cwd();
        const themeCss = fs.readFileSync(path.join(rootDir, 'src/styles/theme.css'), 'utf8');
        const neonCss = fs.readFileSync(path.join(rootDir, 'src/styles/neon.css'), 'utf8');
        return JSON.stringify(scrapeThemeSources({ themeCss, neonCss }));
      });
    }
    return themeTokensModulePromise;
  };

  const getDbLineageModule = (): Promise<string> => {
    if (!dbLineageModulePromise) {
      dbLineageModulePromise = timedModule('dbLineage', () =>
        extractFreshSubprocess(process.cwd(), DB_LINEAGE_CLI_PATH),
      );
    }
    return dbLineageModulePromise;
  };

  return {
    name: 'vite-plugin-project-overview',
    configResolved(config) {
      isStorybookBuild = config.command === 'build' && !process.env.VITEST;
    },
    async buildStart() {
      if (isStorybookBuild) {
        await getKnipModule();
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
      if (id === VIRTUAL_UI_ARGTYPES_ID) {
        return RESOLVED_VIRTUAL_UI_ARGTYPES_ID;
      }
      if (id === VIRTUAL_THEME_TOKENS_ID) {
        return RESOLVED_VIRTUAL_THEME_TOKENS_ID;
      }
      if (id === VIRTUAL_DB_LINEAGE_ID) {
        return RESOLVED_VIRTUAL_DB_LINEAGE_ID;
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
      if (id === RESOLVED_VIRTUAL_UI_ARGTYPES_ID) {
        return getUiArgTypesModule();
      }
      if (id === RESOLVED_VIRTUAL_THEME_TOKENS_ID) {
        return getThemeTokensModule();
      }
      if (id === RESOLVED_VIRTUAL_DB_LINEAGE_ID) {
        return getDbLineageModule();
      }
      return undefined;
    },
    handleHotUpdate({ file, server }) {
      const normalized = file.split(path.sep).join('/');
      const needsContractsSubprocessReload = CONTRACTS_RELOAD_SUBSTRINGS.some((segment) =>
        normalized.includes(segment),
      );
      const isUiArgTypesChange = UI_ARGTYPES_RELOAD_SUBSTRINGS.some((segment) => normalized.includes(segment));
      const isThemeTokensChange = THEME_TOKENS_RELOAD_SUBSTRINGS.some((segment) => normalized.endsWith(segment));
      const isKnipConfigChange = normalized.endsWith('/package.json') || normalized.endsWith('/knip.json');
      const isRelevantSource =
        needsContractsSubprocessReload || SOURCE_WATCH_SUBSTRINGS.some((segment) => normalized.includes(segment));

      if (isRelevantSource || isKnipConfigChange) {
        knipModulePromise = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_KNIP_ID);
      }

      if (isUiArgTypesChange) {
        uiArgTypesModulePromise = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_UI_ARGTYPES_ID);
      }

      if (isThemeTokensChange) {
        themeTokensModulePromise = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_THEME_TOKENS_ID);
      }

      if (isRelevantSource) {
        graphModulePromise = undefined;
        contractsModulePromise = undefined;
        dbLineageModulePromise = undefined;
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_GRAPH_ID);
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_CONTRACTS_ID);
        invalidateVirtualModule(server, RESOLVED_VIRTUAL_DB_LINEAGE_ID);
      }

      if (isRelevantSource || isKnipConfigChange) {
        server.ws.send({ type: 'full-reload' });
      }
    },
  };
}
