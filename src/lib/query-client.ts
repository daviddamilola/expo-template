import { QueryClient } from "@tanstack/react-query";

import { ApiError } from "./api-client";

/** Network failures are worth retrying; a wrong request is not. */
const MAX_RETRIES = 3;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  // 4xx means the request was wrong (bad params, missing auth, not found). Retrying it three
  // times just delays the error the user is going to see anyway, and triples the load on the API.
  if (error instanceof ApiError && error.isClientError) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

/**
 * A factory rather than a module-level singleton: tests need a fresh cache per test, and a
 * singleton created at import time would leak state between them. The app creates exactly one in
 * the root layout and holds it in a ref.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: shouldRetry,
        // Mobile networks are slow and screens get remounted constantly as users move through a
        // stack. A short stale window stops every mount from refiring the same request.
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        // `refetchOnWindowFocus` is a web-only concept; on native it is a no-op unless you wire
        // TanStack Query's `focusManager` to AppState. Left off so behaviour is the same on both.
        refetchOnWindowFocus: false,
        // Fetching on reconnect requires `onlineManager` to know about connectivity. Without
        // `@react-native-community/netinfo` the manager assumes "always online" on native, so
        // this would never fire — see the TanStack Query React Native guide if you need it.
        refetchOnReconnect: true,
      },
      mutations: {
        // Mutations are rarely idempotent. Retrying a POST can create two of something.
        retry: 0,
      },
    },
  });
}
