import {
  DbAccessMode,
  type DbEndpointLineage,
  type DbLineagePayload,
  type DbTableAccess,
} from '#storybook/overview/dbLineageTypes';

export enum LineageSelectionKind {
  TABLE = 'table',
  REPO = 'repo',
  ENDPOINT = 'endpoint',
}

export enum AccessFilterMode {
  ALL = 'all',
  READ = 'read',
  WRITE = 'write',
}

export interface LineageSelection {
  kind: LineageSelectionKind;
  id: string;
}

export interface ConnectedLineageSets {
  tables: Set<string>;
  repos: Set<string>;
  repoMethods: Set<string>;
  endpoints: Set<string>;
}

export function filterEndpointTables(
  endpoint: DbEndpointLineage,
  includeAuthMiddleware: boolean,
  accessFilter: AccessFilterMode,
): DbTableAccess[] {
  return endpoint.tables.filter((t) => {
    if (!includeAuthMiddleware && t.viaAuth === true) {
      return false;
    }
    if (accessFilter === AccessFilterMode.READ) {
      return t.modes.includes(DbAccessMode.READ);
    }
    if (accessFilter === AccessFilterMode.WRITE) {
      return t.modes.includes(DbAccessMode.WRITE);
    }
    return true;
  });
}

export function matchesAccessFilter(modes: readonly DbAccessMode[], accessFilter: AccessFilterMode): boolean {
  if (accessFilter === AccessFilterMode.ALL) {
    return true;
  }
  const required = accessFilter === AccessFilterMode.READ ? DbAccessMode.READ : DbAccessMode.WRITE;
  return modes.includes(required);
}

export function computeConnectedLineage(
  payload: DbLineagePayload,
  selection: LineageSelection | undefined,
  includeAuthMiddleware: boolean,
  accessFilter: AccessFilterMode,
): ConnectedLineageSets | undefined {
  if (!selection) {
    return undefined;
  }

  const tables = new Set<string>();
  const repos = new Set<string>();
  const repoMethods = new Set<string>();
  const endpoints = new Set<string>();

  if (selection.kind === LineageSelectionKind.TABLE) {
    const tableName = selection.id;
    tables.add(tableName);

    for (const repo of payload.repositories) {
      for (const method of repo.methods) {
        const hit = method.tables.find((t) => t.table === tableName && matchesAccessFilter(t.modes, accessFilter));
        if (hit) {
          repos.add(repo.name);
          repoMethods.add(method.id);
        }
      }
    }

    for (const ep of payload.endpoints) {
      const matchingTables = filterEndpointTables(ep, includeAuthMiddleware, accessFilter);
      if (matchingTables.some((t) => t.table === tableName)) {
        endpoints.add(ep.id);
      }
    }
  } else if (selection.kind === LineageSelectionKind.REPO) {
    const repo = payload.repositories.find((r) => r.name === selection.id);
    if (repo) {
      repos.add(repo.name);
      for (const method of repo.methods) {
        const matchingTables = method.tables.filter((t) => matchesAccessFilter(t.modes, accessFilter));
        if (matchingTables.length > 0) {
          repoMethods.add(method.id);
          for (const t of matchingTables) {
            tables.add(t.table);
          }
        }
      }
      for (const ep of payload.endpoints) {
        const calls = ep.repoCalls.filter(
          (c) => c.repoName === repo.name && (includeAuthMiddleware || !c.viaAuth) && repoMethods.has(c.methodId),
        );
        if (calls.length > 0) {
          endpoints.add(ep.id);
        }
      }
    }
  } else if (selection.kind === LineageSelectionKind.ENDPOINT) {
    const ep = payload.endpoints.find((e) => e.id === selection.id);
    if (ep) {
      endpoints.add(ep.id);
      const visibleTables = filterEndpointTables(ep, includeAuthMiddleware, accessFilter);
      for (const t of visibleTables) {
        tables.add(t.table);
      }
      for (const call of ep.repoCalls) {
        if (!includeAuthMiddleware && call.viaAuth) {
          continue;
        }
        repos.add(call.repoName);
        repoMethods.add(call.methodId);
      }
    }
  }

  return { tables, repos, repoMethods, endpoints };
}
