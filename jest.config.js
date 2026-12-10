/**
 * `jest-expo` is the preset to use — it wires in Babel with `babel-preset-expo`, the React Native
 * module mocks, and the asset/platform-extension resolution Metro does. A plain `ts-jest` setup
 * cannot resolve `@/…` aliases, `.web.tsx` variants or `require("…/image.png")`.
 *
 * The bare `jest-expo` preset runs tests once, as iOS. `jest-expo/universal` runs the whole suite
 * four times (ios, android, web, node), which is the right choice if you have platform-specific
 * code paths and roughly four times the CI minutes.
 */
module.exports = {
  preset: "jest-expo",
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  // Order matters — the first pattern that matches wins, so the stylesheet rule has to come
  // before the `@/*` alias or `@/global.css` is rewritten to a path Jest then tries to parse as
  // JavaScript. The alias rules themselves mirror tsconfig `paths`; Jest does not read tsconfig.
  moduleNameMapper: {
    "\\.(css|sass|scss)$": "<rootDir>/jest/style-mock.js",
    "^@/assets/(.*)$": "<rootDir>/assets/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  collectCoverageFrom: ["src/**/*.{ts,tsx}", "!src/**/*.d.ts"],
  testPathIgnorePatterns: ["/node_modules/", "/dist/", "/.expo/"],
};
