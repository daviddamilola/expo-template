import { z } from "zod";

import { ApiError, ApiParseError, apiRequest } from "@/lib/api-client";
import { shouldRetry } from "@/lib/query-client";

const schema = z.object({ id: z.number(), title: z.string() });

// `jest.spyOn` rather than assigning to `globalThis.fetch`: the spy is undone by
// `jest.restoreAllMocks()`, so a stub cannot leak into the next test file.
function mockFetch(response: { ok?: boolean; status?: number; jsonBody?: unknown }) {
  return jest.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: response.ok ?? true,
    status: response.status ?? 200,
    json: async () => response.jsonBody,
    text: async () => JSON.stringify(response.jsonBody ?? ""),
  } as unknown as Response);
}

describe("apiRequest", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("returns the parsed body and resolves the path against the configured base URL", async () => {
    const fetchMock = mockFetch({ jsonBody: { id: 1, title: "hello" } });

    const result = await apiRequest("/items/1", { schema });

    expect(result).toEqual({ id: 1, title: "hello" });
    expect(fetchMock).toHaveBeenCalledWith("https://example.test/items/1", expect.anything());
  });

  it("does not double up slashes when the path has no leading slash", async () => {
    const fetchMock = mockFetch({ jsonBody: { id: 1, title: "hello" } });

    await apiRequest("items/1", { schema, baseUrl: "https://other.test/" });

    expect(fetchMock).toHaveBeenCalledWith("https://other.test/items/1", expect.anything());
  });

  it("throws ApiError carrying the status code for a non-2xx response", async () => {
    mockFetch({ ok: false, status: 404, jsonBody: { message: "nope" } });

    const error = await apiRequest("/items/9", { schema }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).isClientError).toBe(true);
  });

  it("throws ApiParseError when the body does not match the schema", async () => {
    mockFetch({ jsonBody: { id: "not-a-number", title: "hello" } });

    const error = await apiRequest("/items/1", { schema }).catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiParseError);
    expect((error as ApiParseError).issues).toMatch(/id/);
  });
});

describe("shouldRetry", () => {
  it("gives up immediately on a 4xx", () => {
    const error = new ApiError({ status: 422, url: "https://example.test/x", responseBody: "" });

    expect(shouldRetry(0, error)).toBe(false);
  });

  it("retries a 5xx up to three times", () => {
    const error = new ApiError({ status: 503, url: "https://example.test/x", responseBody: "" });

    expect(shouldRetry(0, error)).toBe(true);
    expect(shouldRetry(2, error)).toBe(true);
    expect(shouldRetry(3, error)).toBe(false);
  });

  it("retries an unknown error, such as a dropped connection", () => {
    expect(shouldRetry(0, new TypeError("Network request failed"))).toBe(true);
  });
});
