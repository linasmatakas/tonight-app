import type { z } from 'zod';
import type {
  BoundaryRuleName,
  ViolationSeverity,
} from '#storybook/overview/dependencyGraphTypes';

export interface BoundaryRuleFromMatcher {
  readonly path?: string | readonly string[];
  readonly pathNot?: string | readonly string[];
}

export interface BoundaryRuleToMatcher {
  readonly path?: string | readonly string[];
  readonly pathNot?: string | readonly string[];
  readonly circular?: boolean;
  /** Regex string with capture group 1 identifying a slice name for slice-level DAG cycle detection. */
  readonly sliceCircular?: string;
}

export interface BoundaryForbiddenRule {
  readonly name: BoundaryRuleName;
  readonly comment: string;
  readonly hint?: string;
  readonly severity: ViolationSeverity;
  readonly directImportOnly?: boolean;
  readonly from: BoundaryRuleFromMatcher;
  readonly to: BoundaryRuleToMatcher;
}

export interface BoundaryRuleSet {
  readonly forbidden: readonly BoundaryForbiddenRule[];
}

export interface CruiseConfigOptions {
  validate?: boolean;
  exclude?: readonly string[];
  doNotFollow?: {
    path?: string;
  };
  ruleSet?: BoundaryRuleSet;
}

export enum ClassificationRuleKind {
  SINGLETON = 'singleton',
  SLICE_FOLDER = 'slice-folder',
  SLICE_FILE = 'slice-file',
  CONTEXT_PAIR = 'context-pair',
  SUBFOLDER_FILE = 'subfolder-file',
  FILE = 'file',
}

export type ClassificationRule<
  TCategory extends string = string,
  TTier extends number = number,
> =
  | {
      kind: ClassificationRuleKind.SINGLETON;
      exactFiles?: readonly string[];
      folderPrefixes?: readonly string[];
      nodeId: string;
      label: string;
      shortName: string;
      sublabel: string;
      category: TCategory;
      tier: TTier;
      featureSlice?: string;
    }
  | {
      kind: ClassificationRuleKind.SLICE_FOLDER;
      folderPrefix: string;
      requiredSubfolder?: string;
      idPrefix: string;
      labelPrefix: string;
      category: TCategory;
      tier: TTier;
    }
  | {
      kind: ClassificationRuleKind.SLICE_FILE;
      folderPrefix: string;
      requiredSubfolder: string;
      idPrefix: string;
      labelPrefix: string;
      category: TCategory;
      tier: TTier;
    }
  | {
      kind: ClassificationRuleKind.CONTEXT_PAIR;
      folderPrefix: string;
      hookPathPrefix?: string;
      contextKeys?: readonly string[];
      idPrefix: string;
      labelPrefix: string;
      stripSuffixes: readonly string[];
      nameSuffix: string;
      sublabelSuffix?: string;
      category: TCategory;
      tier: TTier;
    }
  | {
      kind: ClassificationRuleKind.SUBFOLDER_FILE;
      folderPrefix: string;
      idPrefix: string;
      labelPrefix: string;
      sublabelPrefix: string;
      defaultSubfolder: string;
      category: TCategory;
      tier: TTier;
    }
  | {
      kind: ClassificationRuleKind.FILE;
      pathPrefix: string;
      idPrefix: string;
      labelPrefix: string;
      category: TCategory;
      tier: TTier;
    };

export interface DependencyGraphConfig<
  TCategory extends string = string,
  TTier extends number = number,
> {
  entryRoots: string[];
  trackedPrefixes: readonly string[];
  trackedExactFiles: readonly string[];
  excludedPrefixes: readonly string[];
  barrelFileRegex: RegExp;
  bootstrapExactFiles: readonly string[];
  bootstrapFolderPrefixes: readonly string[];
  unclassifiedHintPath: string;
  classificationRules: ReadonlyArray<ClassificationRule<TCategory, TTier>>;
  categorySortOrder: Record<TCategory, number>;
  scopeLabels: {
    allFeatures: (count: number) => string;
    allUi: (count: number) => string;
    allOrchestration: (count: number) => string;
    orchestrationCategories: readonly TCategory[];
  };
  cruiseOptions: CruiseConfigOptions;
}

export interface SharedEnumDescriptor {
  name: string;
  entries: ReadonlyArray<readonly [string, string | number]>;
}

export type SharedEnumResolver = (
  enumValues: readonly unknown[],
  propertyHint?: string
) => SharedEnumDescriptor | undefined;

export interface EndpointContractDefinition<
  TDomain extends string = string,
  TMethod extends string = string,
  TAuth extends string = string,
> {
  readonly domain: TDomain;
  readonly method: TMethod;
  readonly path: string;
  readonly description?: string;
  readonly auth: TAuth;
  readonly params?: z.ZodType;
  readonly query?: z.ZodType;
  readonly body?: z.ZodType;
  readonly response?: z.ZodType;
  readonly successStatusCodes?: readonly number[];
  readonly errorStatusCodes?: readonly number[];
}

export interface ContractErrorStatusMeta {
  label: string;
  description: string;
  payloadType: string;
}

export interface ApiContractsExtractorConfig<
  TDomain extends string = string,
  TMethod extends string = string,
  TStatus extends string = string,
  TAuth extends string = string,
> {
  contracts: Record<
    string,
    Record<string, EndpointContractDefinition<TDomain, TMethod, TAuth> | string>
  >;
  contractGroupSuffix: string;
  schemas: Record<string, unknown>;
  resolveEnum: SharedEnumResolver;
  serverRoutesDir: string;
  serverRouteBinder: string;
  clientApiDir: string;
  clientApiCaller: string;
  ignoredClientParams: readonly string[];
  inferErrorCodes: (
    contract: EndpointContractDefinition<TDomain, TMethod, TAuth>
  ) => number[];
  classifyFallbackDomain: (routePath: string) => TDomain;
  domainLabels: Partial<Record<TDomain, string>>;
  errorStatusMeta: Record<number, ContractErrorStatusMeta>;
  sortOrder: {
    statuses: Record<TStatus, number>;
    methods: Record<TMethod, number>;
  };
}

