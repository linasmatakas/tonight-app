import type { NextFunction, Request, Response, Router } from 'express';
import type { z } from 'zod';
import { ContractAuthLevel, ContractHttpMethod, type AnyApiEndpointContract } from '#shared/schemas/contractDsl';
import type { User } from '#shared/types';
import { getAuthenticatedUser } from '../auth';
import { isProductionAppEnv } from '../utils/appEnv';

const EXPRESS_METHOD_MAP: Record<ContractHttpMethod, 'get' | 'post' | 'put' | 'patch' | 'delete'> = {
  [ContractHttpMethod.GET]: 'get',
  [ContractHttpMethod.POST]: 'post',
  [ContractHttpMethod.PUT]: 'put',
  [ContractHttpMethod.PATCH]: 'patch',
  [ContractHttpMethod.DELETE]: 'delete',
};

type InferOrFallback<TSchema, TFallback> = [Exclude<TSchema, undefined>] extends [never]
  ? TFallback
  : Exclude<TSchema, undefined> extends z.ZodType
    ? z.infer<Exclude<TSchema, undefined>>
    : TFallback;

export interface ValidatedContractContext<TContract extends AnyApiEndpointContract> {
  params: InferOrFallback<TContract['params'], Record<string, string>>;
  query: InferOrFallback<TContract['query'], Record<string, unknown>>;
  body: InferOrFallback<TContract['body'], unknown>;
  user: TContract['auth'] extends ContractAuthLevel.REQUIRED ? User : User | undefined;
}

/**
 * Registers an Express route directly from a shared `ApiEndpointContract`,
 * validating auth/params/query/body/response and passing inferred validated values to `handler`.
 */
export function bindContractRoute<TContract extends AnyApiEndpointContract>(
  router: Router,
  contract: TContract,
  handler: (req: Request, res: Response, validated: ValidatedContractContext<TContract>) => unknown | Promise<unknown>,
): void {
  const expressMethod = EXPRESS_METHOD_MAP[contract.method];

  router[expressMethod](contract.routePath, (req: Request, res: Response, next: NextFunction) => {
    void (async () => {
      let validatedUser: User | undefined;
      if (contract.auth === ContractAuthLevel.REQUIRED) {
        validatedUser = await getAuthenticatedUser(req, res);
        if (!validatedUser) {
          res.status(401).json({ error: 'Not authenticated' });
          return;
        }
      } else if (contract.auth === ContractAuthLevel.OPTIONAL) {
        validatedUser = await getAuthenticatedUser(req, res);
      }

      let validatedParams: unknown = req.params;
      if (contract.params) {
        const parsed = contract.params.safeParse(req.params);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid route parameters',
            details: parsed.error.issues,
          });
          return;
        }
        validatedParams = parsed.data;
      }

      let validatedQuery: unknown = req.query;
      if (contract.query) {
        const parsed = contract.query.safeParse(req.query);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid query parameters',
            details: parsed.error.issues,
          });
          return;
        }
        validatedQuery = parsed.data;
      }

      let validatedBody: unknown = req.body;
      if (contract.body) {
        const parsed = contract.body.safeParse(req.body);
        if (!parsed.success) {
          res.status(400).json({
            error: parsed.error.issues[0]?.message ?? 'Invalid request body',
            details: parsed.error.issues,
          });
          return;
        }
        req.body = parsed.data;
        validatedBody = parsed.data;
      }

      if (contract.response && !isProductionAppEnv()) {
        const originalJson = res.json.bind(res);
        res.json = function (this: Response, responseBody: unknown) {
          if (res.statusCode < 400) {
            const parsed = contract.response?.safeParse(responseBody);
            if (parsed && !parsed.success) {
              const summary = `[API Contract Violation] ${req.method} ${req.path} (${res.statusCode}) response does not match contract`;
              if (process.env.NODE_ENV === 'test') {
                console.error(summary, parsed.error.issues);
              } else {
                console.warn(`${summary}:`, parsed.error.issues);
              }
            }
          }
          return originalJson(responseBody);
        };
      }

      const validated = {
        params: validatedParams,
        query: validatedQuery,
        body: validatedBody,
        user: validatedUser,
      } as ValidatedContractContext<TContract>;

      await handler(req, res, validated);
    })().catch(next);
  });
}
