import { parseEnv } from "@/lib/env";

describe("parseEnv", () => {
  it("accepts the shape app.config.ts produces", () => {
    const env = parseEnv({
      appEnv: "production",
      apiUrl: "https://api.example.com",
      sentryDsn: "",
      eas: { projectId: "abc-123" },
    });

    expect(env.appEnv).toBe("production");
    expect(env.apiUrl).toBe("https://api.example.com");
    expect(env.eas?.projectId).toBe("abc-123");
  });

  it("accepts an http localhost API for local development", () => {
    expect(parseEnv({ appEnv: "development", apiUrl: "http://localhost:8081" }).apiUrl).toBe(
      "http://localhost:8081",
    );
  });

  it("defaults sentryDsn to an empty string when it is absent", () => {
    expect(parseEnv({ appEnv: "development", apiUrl: "https://api.example.com" }).sentryDsn).toBe(
      "",
    );
  });

  it("rejects a scheme-less apiUrl and names the field", () => {
    // Worth a test of its own: bare `z.url()` accepts this, because WHATWG URL parsing reads
    // "localhost:" as the scheme. The `protocol` constraint in the schema is what catches it.
    expect(() => parseEnv({ appEnv: "development", apiUrl: "localhost:8081" })).toThrow(/apiUrl/);
  });

  it("rejects an unknown appEnv", () => {
    expect(() => parseEnv({ appEnv: "staging", apiUrl: "https://api.example.com" })).toThrow(
      /appEnv/,
    );
  });

  it("rejects a completely missing config rather than falling back to defaults", () => {
    expect(() => parseEnv(undefined)).toThrow(/Invalid app configuration/);
  });
});
