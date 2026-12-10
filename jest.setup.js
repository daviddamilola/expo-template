// RNTL 14 registers its Jest matchers on import, so there is nothing to `extend-expect` here.

// `expo-constants` reads the app manifest, which does not exist under Jest — `expoConfig` comes
// back null and importing `@/lib/env` would throw before any test ran. Supplying the same `extra`
// block `app.config.ts` produces keeps module-level validation (the point of env.ts) intact while
// giving every test a known configuration. Tests that exercise validation itself call `parseEnv`
// directly instead.
jest.mock("expo-constants", () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        appEnv: "development",
        apiUrl: "https://example.test",
        sentryDsn: "",
        eas: { projectId: "00000000-0000-0000-0000-000000000000" },
      },
    },
  },
}));

// expo-updates has no native module under Jest; stub the surface `src/lib/updates.ts` touches.
jest.mock("expo-updates", () => ({
  isEnabled: false,
  isEmbeddedLaunch: true,
  runtimeVersion: "1.0.0",
  updateId: null,
  channel: null,
  checkForUpdateAsync: jest.fn(),
  fetchUpdateAsync: jest.fn(),
  reloadAsync: jest.fn(),
}));
