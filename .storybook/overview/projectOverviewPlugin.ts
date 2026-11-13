import { API_CONTRACTS_CONFIG } from './apiContractsConfig';
import { DEPENDENCY_GRAPH_CONFIG } from './dependencyCruiserConfig';
import { dependencyGraphPlugin } from './dependencyGraphPlugin';

/**
 * Project wiring for the generic Overview Dependency Graph & API Contracts plugin.
 */
export function projectOverviewPlugin() {
  return dependencyGraphPlugin({
    dependencyGraph: DEPENDENCY_GRAPH_CONFIG,
    apiContracts: API_CONTRACTS_CONFIG,
    contractsCliPath: '.storybook/overview/dependencyGraph/extractContractsCli.ts',
    watchPaths: {
      contractsReloadSubstrings: ['/src/schemas/', '/src/types/'],
      sourceSubstrings: ['/server/', '/src/'],
    },
  });
}
