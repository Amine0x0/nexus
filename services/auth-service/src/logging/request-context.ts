import { AsyncLocalStorage } from 'node:async_hooks';

export interface RequestContext {
  requestId: string;
  method?: string;
  url?: string;
  userId?: number;
  userTag?: string;
}

/**
 * Carries the per-request identity across `await` boundaries so that any
 * logger call made while handling a request is tagged with its request id,
 * without threading the id through every service signature.
 */
const storage = new AsyncLocalStorage<RequestContext>();

export function runWithRequestContext<T>(
  context: RequestContext,
  fn: () => T,
): T {
  return storage.run(context, fn);
}

export function currentRequestContext(): RequestContext | undefined {
  return storage.getStore();
}

/**
 * Adds identity discovered mid-request (the guard resolves the user after the
 * interceptor has already logged the request line).
 */
export function patchRequestContext(patch: Partial<RequestContext>): void {
  const store = storage.getStore();
  if (store) Object.assign(store, patch);
}
