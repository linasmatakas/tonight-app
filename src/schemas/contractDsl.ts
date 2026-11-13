/**
 * API Contract DSL (Domain-Specific Language)
 *
 * A DSL is a small, purpose-built helper API tailored to one specific task instead
 * of writing repetitive boilerplate objects by hand.
 *
 * Here, `createContractGroup(domain, mountPath, (r) => ...)` provides `r.get`, `r.post`,
 * `r.put`, and `r.del` builders so each domain schema file can declare typed HTTP
 * endpoints concisely while automatically inheriting the mount path, HTTP method,
 * default public auth level, and request/response Zod type inference.
 */
import type { z } from 'zod';

export enum ContractHttpMethod {
  GET = 'GET',
  POST = 'POST',
  PUT = 'PUT',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

export enum ContractAuthLevel {
  REQUIRED = 'required',
  OPTIONAL = 'optional',
  PUBLIC = 'public',
}

export enum ContractDomain {
  AUTH = 'auth',
  ACTIVITIES = 'activities',
  PLACES = 'places',
  SUGGESTIONS = 'suggestions',
  NOTIFICATIONS = 'notifications',
  SYSTEM = 'system',
}

export interface EndpointSpec {
  auth?: ContractAuthLevel;
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  response?: z.ZodType;
  successStatusCodes?: readonly number[];
  errorStatusCodes?: readonly number[];
}

type SpecField<TSpec, K extends keyof EndpointSpec> = K extends keyof TSpec ? TSpec[K] : never;
type EmptySpec = Record<never, never>;
type NoQuery = { query?: never };
type NoBody = { body?: never };

export interface AnyApiEndpointContract {
  readonly domain: ContractDomain;
  readonly method: ContractHttpMethod;
  readonly routePath: string;
  readonly path: string;
  readonly description: string;
  readonly auth: ContractAuthLevel;
  readonly params?: z.ZodType;
  readonly query?: z.ZodType;
  readonly body?: z.ZodType;
  readonly response?: z.ZodType;
  readonly successStatusCodes?: readonly number[];
  readonly errorStatusCodes?: readonly number[];
}

export interface ApiEndpointContract<TSpec extends EndpointSpec = EndpointSpec> {
  readonly domain: ContractDomain;
  readonly method: ContractHttpMethod;
  readonly routePath: string;
  readonly path: string;
  readonly description: string;
  readonly auth: 'auth' extends keyof TSpec
    ? Exclude<TSpec['auth'], undefined>
    : ContractAuthLevel.PUBLIC;
  readonly params?: SpecField<TSpec, 'params'>;
  readonly query?: SpecField<TSpec, 'query'>;
  readonly body?: SpecField<TSpec, 'body'>;
  readonly response?: SpecField<TSpec, 'response'>;
  readonly successStatusCodes?: readonly number[];
  readonly errorStatusCodes?: readonly number[];
}

function joinContractPath(mountPath: string, routePath: string): string {
  const joined = mountPath && routePath === '/' ? mountPath : `${mountPath}${routePath}`;
  return joined.replace(/\/+/g, '/');
}

function makeEndpoint<const TSpec extends EndpointSpec = EmptySpec>(
  domain: ContractDomain,
  mountPath: string,
  method: ContractHttpMethod,
  routePath: string,
  description: string,
  spec?: TSpec
): ApiEndpointContract<TSpec>;
function makeEndpoint(
  domain: ContractDomain,
  mountPath: string,
  method: ContractHttpMethod,
  routePath: string,
  description: string,
  spec?: EndpointSpec
): AnyApiEndpointContract {
  return {
    domain,
    method,
    routePath,
    path: joinContractPath(mountPath, routePath),
    description,
    auth: spec?.auth ?? ContractAuthLevel.PUBLIC,
    params: spec?.params,
    query: spec?.query,
    body: spec?.body,
    response: spec?.response,
    successStatusCodes: spec?.successStatusCodes,
    errorStatusCodes: spec?.errorStatusCodes,
  };
}

export function createContractGroup<T extends Record<string, AnyApiEndpointContract>>(
  domain: ContractDomain,
  mountPath: string,
  build: (r: {
    get: <const TSpec extends EndpointSpec & NoBody = EmptySpec>(
      routePath: string,
      description: string,
      spec?: TSpec
    ) => ApiEndpointContract<TSpec>;
    post: <const TSpec extends EndpointSpec = EmptySpec>(
      routePath: string,
      description: string,
      spec?: TSpec
    ) => ApiEndpointContract<TSpec>;
    put: <const TSpec extends EndpointSpec & NoQuery = EmptySpec>(
      routePath: string,
      description: string,
      spec?: TSpec
    ) => ApiEndpointContract<TSpec>;
    del: <const TSpec extends EndpointSpec & NoQuery & NoBody = EmptySpec>(
      routePath: string,
      description: string,
      spec?: TSpec
    ) => ApiEndpointContract<TSpec>;
  }) => T
): T & { readonly mountPath: string } {
  const group = build({
    get: (routePath, description, spec) =>
      makeEndpoint(domain, mountPath, ContractHttpMethod.GET, routePath, description, spec),
    post: (routePath, description, spec) =>
      makeEndpoint(domain, mountPath, ContractHttpMethod.POST, routePath, description, spec),
    put: (routePath, description, spec) =>
      makeEndpoint(domain, mountPath, ContractHttpMethod.PUT, routePath, description, spec),
    del: (routePath, description, spec) =>
      makeEndpoint(domain, mountPath, ContractHttpMethod.DELETE, routePath, description, spec),
  });

  Object.defineProperty(group, 'mountPath', {
    value: mountPath,
    enumerable: false,
    configurable: true,
  });

  return group as T & { readonly mountPath: string };
}

export function inferContractErrorCodes(contract: {
  auth?: ContractAuthLevel;
  params?: z.ZodType;
  query?: z.ZodType;
  body?: z.ZodType;
  errorStatusCodes?: readonly number[];
}): number[] {
  const codes = new Set<number>(contract.errorStatusCodes ?? []);
  if (contract.auth === ContractAuthLevel.REQUIRED) {
    codes.add(401);
  }
  if (contract.params || contract.query || contract.body) {
    codes.add(400);
  }
  return Array.from(codes).sort((a, b) => a - b);
}
