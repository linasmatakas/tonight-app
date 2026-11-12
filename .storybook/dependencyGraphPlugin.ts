import type { Plugin } from 'vite';
import type { SrcDependencyGraphPayload } from '#storybook/helpers/dependencyGraphTypes';
import { buildSrcDependencyGraph } from './dependencyGraph/graphBuilder';

const VIRTUAL_MODULE_ID = 'virtual:dependency-graph';
const RESOLVED_VIRTUAL_MODULE_ID = '\0' + VIRTUAL_MODULE_ID;

export function dependencyGraphPlugin(): Plugin {
  let cachedPayload: SrcDependencyGraphPayload | undefined;

  return {
    name: 'vite-plugin-src-dependency-graph',
    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_MODULE_ID;
      }
      return undefined;
    },
    async load(id) {
      if (id !== RESOLVED_VIRTUAL_MODULE_ID) {
        return undefined;
      }
      if (!cachedPayload) {
        cachedPayload = await buildSrcDependencyGraph(process.cwd());
      }
      return `export default ${JSON.stringify(cachedPayload)};`;
    },
    handleHotUpdate({ file }) {
      if (file.includes('/src/') || file.includes('/server')) {
        cachedPayload = undefined;
      }
    },
  };
}
