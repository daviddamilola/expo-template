import type { ConfigContext, ExpoConfig } from "expo/config";

/**
 * Dynamic, typed app config.
 *
 * This file runs in Node at bundle/build time, so reading `process.env` here is safe and is the
 * only place the template does it. Anything the running app needs is copied into `extra` below and
 * read back through `expo-constants` (see `src/lib/env.ts`) — `process.env` is not reliably
 * available inside a release binary, but `extra` is embedded in the manifest and therefore is.
 *
 * `EXPO_PUBLIC_*` variables are additionally inlined by Metro, but they are inlined per-bundle,
 * which means an EAS Update built from a different environment can silently disagree with the
 * binary. Routing everything through `extra` keeps one source of truth.
 */

/** Which flavour of the app we are configuring. Drives bundle IDs, names and the update channel. */
type AppEnv = "development" | "preview" | "production";

const APP_ENV = (process.env.APP_ENV ?? "development") as AppEnv;

if (!["development", "preview", "production"].includes(APP_ENV)) {
  throw new Error(`APP_ENV must be development, preview or production (received "${APP_ENV}")`);
}

/**
 * Replace with the project ID that `eas init` prints (it also writes it here for you).
 * Left as a placeholder so the template stays buildable without an Expo account; `eas build` is
 * the only thing that needs it, and it fails loudly with a useful message if it is missing.
 */
const EAS_PROJECT_ID = process.env.EAS_PROJECT_ID ?? "00000000-0000-0000-0000-000000000000";

/** Reverse-DNS prefix for the native identifiers. One env var so forks do not have to grep. */
const BUNDLE_PREFIX = process.env.APP_BUNDLE_PREFIX ?? "com.example.expotemplate";

/**
 * Dev, preview and production builds get distinct identifiers so all three can sit on one device
 * at the same time — the single most useful thing this file does day to day.
 */
const IDENTIFIER_SUFFIX: Record<AppEnv, string> = {
  development: ".dev",
  preview: ".preview",
  production: "",
};

const NAME_SUFFIX: Record<AppEnv, string> = {
  development: " (Dev)",
  preview: " (Preview)",
  production: "",
};

const identifier = `${BUNDLE_PREFIX}${IDENTIFIER_SUFFIX[APP_ENV]}`;

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: `Expo Template${NAME_SUFFIX[APP_ENV]}`,
  slug: "expo-template",
  version: "1.0.0",
  orientation: "portrait",
  icon: "./assets/images/icon.png",
  /**
   * Deep-link scheme. Required by expo-router for native linking and by any OAuth redirect.
   * Per-environment so a dev build does not steal links meant for the production app.
   */
  scheme: `expotemplate${IDENTIFIER_SUFFIX[APP_ENV].replace(".", "")}`,
  userInterfaceStyle: "automatic",

  // NOTE: there is deliberately no `newArchEnabled` key. React Native 0.88 / SDK 58 removed the
  // legacy architecture entirely — the new architecture is the only one, is compiled in
  // unconditionally, and the config key no longer exists in the Expo config schema. Setting it
  // would be a type error here and an "unknown field" warning from `expo-doctor`.

  ios: {
    bundleIdentifier: identifier,
    icon: "./assets/expo.icon",
    supportsTablet: true,
  },

  android: {
    package: identifier,
    adaptiveIcon: {
      backgroundColor: "#E6F4FE",
      foregroundImage: "./assets/images/android-icon-foreground.png",
      backgroundImage: "./assets/images/android-icon-background.png",
      monochromeImage: "./assets/images/android-icon-monochrome.png",
    },
    predictiveBackGestureEnabled: false,
  },

  web: {
    /**
     * `static` prerenders every route to HTML, which is what the Vercel / Netlify / Cloudflare
     * Pages deploy in `docs/DEPLOYMENT.md` expects. Switch to `"server"` if you add API routes or
     * server data loaders — those need a Node runtime, not a static bucket.
     */
    output: "static",
    favicon: "./assets/images/favicon.png",
    bundler: "metro",
  },

  /**
   * EAS Update. `runtimeVersion` is the compatibility contract between a JS update and the native
   * binary it lands on: the `fingerprint` policy hashes the actual native dependency graph, so a
   * build that added a native module automatically refuses updates built before it. That is
   * strictly safer than `appVersion` or `sdkVersion`, which let you push JS that calls into native
   * code the installed binary does not contain.
   */
  updates: {
    url: `https://u.expo.dev/${EAS_PROJECT_ID}`,
    // 0 means "never block startup on the network"; the update downloads in the background and is
    // applied on the next launch. Raise it only if a stale first launch is unacceptable.
    fallbackToCacheTimeout: 0,
  },
  runtimeVersion: { policy: "fingerprint" },

  plugins: [
    "expo-router",
    "expo-updates",
    [
      "expo-splash-screen",
      {
        backgroundColor: "#208AEF",
        image: "./assets/images/splash-icon.png",
        imageWidth: 76,
      },
    ],
  ],

  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },

  /**
   * Everything the running app is allowed to read at runtime. Keep this list small and keep it
   * free of secrets: `extra` ships inside the binary and inside every published update, so anyone
   * with the app can read it. API keys that must stay private belong behind your own backend.
   */
  extra: {
    appEnv: APP_ENV,
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? "https://jsonplaceholder.typicode.com",
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? "",
    eas: {
      projectId: EAS_PROJECT_ID,
    },
  },

  owner: process.env.EXPO_OWNER,
});
