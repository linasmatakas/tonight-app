import type { ApiEndpointDomain, EndpointAuthPolicy, HttpMethod } from './apiContractsTypes';

export enum DbAccessMode {
  READ = 'read',
  WRITE = 'write',
}

export interface DbForeignKeyRef {
  targetTable: string;
  targetColumn: string;
  onDelete?: string;
}

export interface DbColumnInfo {
  name: string;
  tsProperty: string;
  sqlType: string;
  isPrimaryKey: boolean;
  isIdentity: boolean;
  isNotNull: boolean;
  isUnique: boolean;
  hasDefault: boolean;
  references?: DbForeignKeyRef;
}

export interface DbIndexInfo {
  name: string;
  columns: string[];
}

export interface DbTableInfo {
  name: string;
  exportName: string;
  filePath: string;
  line: number;
  columns: DbColumnInfo[];
  compositePrimaryKey: string[];
  indexes: DbIndexInfo[];
}

export interface DbTableAccess {
  table: string;
  modes: DbAccessMode[];
  viaTransaction: boolean;
  viaAuth?: boolean;
}

export interface DbRepoMethodInfo {
  id: string;
  repoName: string;
  methodName: string;
  filePath: string;
  line: number;
  usesTransaction: boolean;
  tables: DbTableAccess[];
}

export interface DbRepoInfo {
  name: string;
  storeProperty: string;
  filePath: string;
  methods: DbRepoMethodInfo[];
  tables: DbTableAccess[];
}

export interface DbEndpointRepoCall {
  repoName: string;
  methodName: string;
  methodId: string;
  viaAuth: boolean;
  viaHelper?: string;
}

export interface DbEndpointLineage {
  id: string;
  method: HttpMethod;
  path: string;
  domain: ApiEndpointDomain;
  authPolicy: EndpointAuthPolicy;
  filePath: string;
  line: number;
  repoCalls: DbEndpointRepoCall[];
  tables: DbTableAccess[];
}

export interface DbMigrationInfo {
  idx: number;
  tag: string;
  when: number;
}

export interface DbLineageSummary {
  tablesCount: number;
  reposCount: number;
  repoMethodsCount: number;
  endpointsCount: number;
  endpointsWithDirectDbCount: number;
  migrationsCount: number;
  orphanTablesCount: number;
  orphanTables: string[];
}

export interface DbLineagePayload {
  tables: DbTableInfo[];
  repositories: DbRepoInfo[];
  endpoints: DbEndpointLineage[];
  migrations: DbMigrationInfo[];
  summary: DbLineageSummary;
}
