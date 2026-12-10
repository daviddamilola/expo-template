import { z } from "zod";

import { env } from "./env";

/**
 * A thin, typed `fetch` wrapper.
 *
 * Two jobs: turn non-2xx responses into a thrown `ApiError` carrying the status code (so the
 * retry policy in `query-client.ts` can tell a 404 from a network blip), and parse every success
 * response through a zod schema so the rest of the app never handles an unvalidated `any`.
 */

/** Thrown for any non-2xx response. */
export class ApiError extends Error {
  readonly status: number;
  readonly url: string;
  readonly responseBody: string;

  // Fields are assigned explicitly rather than declared as constructor parameter properties,
  // which `erasableSyntaxOnly` (enabled in tsconfig.json) disallows — Babel strips types without
  // type information, so it cannot generate the implicit assignments those would need.
  constructor(options: { status: number; url: string; responseBody: string }) {
    super(`Request to ${options.url} failed with status ${options.status}`);
    this.name = "ApiError";
    this.status = options.status;
    this.url = options.url;
    this.responseBody = options.responseBody;
  }

  /** 4xx means the request itself was wrong; retrying it will fail the same way. */
  get isClientError(): boolean {
    return this.status >= 400 && this.status < 500;
  }
}

/** Thrown when the server replied successfully but not in the shape the caller asked for. */
export class ApiParseError extends Error {
  readonly url: string;
  readonly issues: string;

  constructor(options: { url: string; issues: string }) {
    super(`Response from ${options.url} did not match the expected schema:\n${options.issues}`);
    this.name = "ApiParseError";
    this.url = options.url;
    this.issues = options.issues;
  }
}

export type ApiRequestOptions<TSchema extends z.ZodType> = {
  /** Schema the response body must satisfy. The return type is inferred from it. */
  schema: TSchema;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Serialised as JSON. Omit for GET. */
  body?: unknown;
  headers?: Record<string, string>;
  /** Pass TanStack Query's `signal` so cancelled queries abort in flight. */
  signal?: AbortSignal;
  /** Overrides `env.apiUrl`; mainly useful in tests and for talking to a second service. */
  baseUrl?: string;
};

function joinUrl(baseUrl: string, path: string): string {
  if (/^https?:\/\//.test(path)) {
    return path;
  }
  return `${baseUrl.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function apiRequest<TSchema extends z.ZodType>(
  path: string,
  options: ApiRequestOptions<TSchema>,
): Promise<z.output<TSchema>> {
  const { schema, method = "GET", body, headers, signal, baseUrl = env.apiUrl } = options;
  const url = joinUrl(baseUrl, path);

  const response = await fetch(url, {
    method,
    signal,
    headers: {
      Accept: "application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    // Read the body as text: an error response is not guaranteed to be JSON, and a failed
    // `response.json()` here would mask the real status code.
    throw new ApiError({
      status: response.status,
      url,
      responseBody: await response.text().catch(() => ""),
    });
  }

  const parsed = schema.safeParse(await response.json());

  if (!parsed.success) {
    throw new ApiParseError({ url, issues: z.prettifyError(parsed.error) });
  }

  return parsed.data;
}
