import Constants from "expo-constants";
import { z } from "zod";

/**
 * Runtime configuration, validated once at startup.
 *
 * The values come from `expo.extra` in `app.config.ts` — not from `process.env`. That matters:
 * `process.env` exists while Metro is bundling, but a release binary has no process environment,
 * and an EAS Update downloaded later was bundled in a different environment entirely. `extra` is
 * part of the manifest that ships with the binary and with every update, so it is the only source
 * that is correct in all three cases (dev server, store build, OTA update).
 *
 * Validating here means a misconfigured build fails immediately with a readable message, rather
 * than surfacing later as `fetch("undefined/users")`.
 */

const envSchema = z.object({
  /** Which flavour of the app this bundle was configured for. */
  appEnv: z.enum(["development", "preview", "production"]),

  /**
   * Absolute base URL for `apiRequest`. `z.url()` is zod 4's top-level URL format; the `protocol`
   * option matters more than it looks, because bare `z.url()` happily accepts "localhost:8081"
   * (WHATWG reads that as the scheme "localhost:") — a very common .env typo that would then fail
   * at the first fetch instead of at startup.
   */
  apiUrl: z.url({ protocol: /^https?$/ }),

  /**
   * Empty string means "no crash reporter configured", which is the template default.
   * Anything non-empty has to be a real URL so a typo cannot silently disable reporting.
   */
  sentryDsn: z.union([z.literal(""), z.url()]).default(""),

  /** Present once `eas init` has run. Absent in a fresh clone, so it stays optional. */
  eas: z
    .object({
      projectId: z.string(),
    })
    .optional(),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Exported separately from `env` so tests can exercise the validation without reaching for
 * `expo-constants` mocks.
 */
export function parseEnv(extra: unknown): Env {
  const result = envSchema.safeParse(extra ?? {});

  if (!result.success) {
    // `z.prettifyError` (zod 4) renders the issue tree as readable lines instead of a JSON blob.
    throw new Error(
      `Invalid app configuration in expo.extra:\n${z.prettifyError(result.error)}\n\n` +
        "Check `extra` in app.config.ts and your .env file (see .env.example).",
    );
  }

  return result.data;
}

export const env = parseEnv(Constants.expoConfig?.extra);

/** Convenience flags. `__DEV__` tells you about the bundle; `appEnv` tells you about the build. */
export const isProduction = env.appEnv === "production";
export const isDevelopment = env.appEnv === "development";
