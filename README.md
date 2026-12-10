# expo-template

A starting point for an Expo app that is meant to ship: file-based routing, typed and validated
runtime config, a server-state layer, build profiles for three environments, over-the-air updates
and CI that actually runs.

It is a **managed (Continuous Native Generation) project**. There is no `ios/` or `android/`
directory and there is not meant to be — see [No native bridge](#no-native-bridge) below.

## Stack

| Package                         | Version          | What it does here                                                  |
| ------------------------------- | ---------------- | ------------------------------------------------------------------ |
| `expo`                          | 58.1.2           | SDK, CLI, config system                                            |
| `expo-router`                   | 58.0.35          | File-based routing in `src/app`, typed routes, deep links          |
| `react-native`                  | 0.88.2           | New architecture only; the legacy one is gone in this release      |
| `react` / `react-dom`           | 19.3.0           | React Compiler is enabled via `experiments.reactCompiler`          |
| `react-native-web`              | 0.21.4           | Web target, static-rendered by `expo export`                       |
| `typescript`                    | 6.0.3            | `strict`, `erasableSyntaxOnly`, `verbatimModuleSyntax`             |
| `zod`                           | 4.6.7            | Validates `expo.extra` at startup and every API response           |
| `@tanstack/react-query`         | 5.108.7          | Server state: caching, retries, request cancellation               |
| `expo-updates`                  | 58.0.23          | EAS Update, `fingerprint` runtime version policy                   |
| `react-native-reanimated`       | 4.7.1            | Animations (`react-native-worklets` 0.13.0)                        |
| `jest` / `jest-expo`            | 30.5.2 / 58.0.16 | Test runner with Metro-compatible resolution                       |
| `@testing-library/react-native` | 14.1.1           | Component tests (`render` is **async** in v14)                     |
| `eslint` / `eslint-config-expo` | 9.39.5 / 58.0.4  | Linting via `expo lint`; held at ESLint 9 (see `eslint.config.js`) |
| `prettier`                      | 3.10.2           | Formatting                                                         |

Node 24 (`.nvmrc`), Yarn Classic 1.22.19. `yarn.lock` is committed and CI installs with
`--frozen-lockfile`.

## Getting started

```sh
nvm use                       # Node 24
yarn install
cp .env.example .env.local    # then edit it
yarn start
```

Press `i`, `a` or `w` in the terminal to open iOS, Android or web. The scaffold screens run in
Expo Go; once you add a library with native code you will need a development build
(`eas build --profile development`, or `npx expo run:ios`).

Use `npx expo install <package>` rather than `yarn add` for anything in the Expo or React Native
ecosystem — it resolves the version that matches SDK 58. Yarn Classic does not install peer
dependencies, so if an install warns about an unmet peer, add it explicitly.

## Scripts

| Script              | What it runs                                            |
| ------------------- | ------------------------------------------------------- |
| `yarn start`        | `expo start` — dev server for all platforms             |
| `yarn android`      | `expo start --android`                                  |
| `yarn ios`          | `expo start --ios`                                      |
| `yarn web`          | `expo start --web`                                      |
| `yarn typecheck`    | `tsc --noEmit`                                          |
| `yarn lint`         | `expo lint` (ESLint flat config, `src` only)            |
| `yarn lint:fix`     | the same with `--fix`                                   |
| `yarn format`       | `prettier --write .`                                    |
| `yarn format:check` | `prettier --check .` — what to run in a pre-commit hook |
| `yarn test`         | `jest --ci` — single pass, no watcher                   |
| `yarn test:watch`   | `jest --watch`                                          |

CI (`.github/workflows/ci.yml`) runs install, typecheck, lint and test on every push to `main` and
every pull request.

## Project layout

```
app.config.ts            Typed dynamic app config; reads process.env, writes expo.extra
eas.json                 Build profiles (development / preview / production) + submit profile
eslint.config.js         ESLint flat config
jest.config.js           jest-expo preset, path aliases, CSS mock
jest.setup.js            Mocks for expo-constants and expo-updates
tsconfig.json            Strict TS; see the comments in the file for why each flag is on
types/expo.d.ts          Tracked reference to Expo's ambient types (expo-env.d.ts is gitignored)
docs/DEPLOYMENT.md        EAS Build / Submit / Update and web hosting
assets/                  Icons, splash, images
src/
  app/                   Routes. Every file is a screen; _layout.tsx files are navigators
    _layout.tsx          Root: QueryClientProvider, theme, Stack, ErrorBoundary export
    +not-found.tsx       Catch-all for unmatched URLs
    (tabs)/              Tab group — the group name is not part of the URL
      _layout.tsx        Renders AppTabs (native tabs on device, custom tab list on web)
      index.tsx          Home
      explore.tsx        Example content
  components/            Presentational components. `.web.tsx` variants are picked by Metro
  constants/theme.ts     Colours, spacing, fonts
  features/posts/        Example feature: zod schema + fetcher + TanStack Query options
  hooks/                 useColorScheme, useTheme
  lib/
    env.ts               Validates expo.extra with zod; exports `env`
    api-client.ts        apiRequest: typed fetch + zod-parsed responses + ApiError
    query-client.ts      QueryClient factory and the retry policy
    updates.ts           Manual EAS Update check / reload helpers
```

Keep non-route code out of `src/app` — expo-router treats every file there as a screen.

## Environment variables

Three things are going on, and they are easy to confuse:

1. **`app.config.ts` reads `process.env`.** It runs in Node while bundling, so a `.env.local` file
   or a shell variable or an EAS build profile's `env` block all work there.
2. **The app reads `expo.extra`.** `app.config.ts` copies what the app needs into `extra`, which
   is embedded in the manifest and therefore present in a release binary and in every published
   update. `process.env` is not: a release binary has no process environment, and an OTA update was
   bundled in a different environment entirely.
3. **`src/lib/env.ts` validates `extra` with zod at startup.** A missing or malformed value fails
   immediately with a message naming the field, instead of surfacing later as a request to
   `undefined/posts`.

So: add a variable to `.env.example`, read it in `app.config.ts`, put it in `extra`, add it to the
schema in `src/lib/env.ts`, and consume `env.yourValue` everywhere else.

| Variable                 | Used for                                                                           |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `APP_ENV`                | `development` / `preview` / `production`. Drives name, identifiers, update channel |
| `APP_BUNDLE_PREFIX`      | Reverse-DNS prefix; `.dev` and `.preview` are appended automatically               |
| `EXPO_PUBLIC_API_URL`    | Base URL for `apiRequest`. Must be `http://` or `https://`                         |
| `EAS_PROJECT_ID`         | From `eas init`. Only needed for `eas build` / `eas update`                        |
| `EXPO_OWNER`             | Expo account or organisation that owns the project (optional)                      |
| `EXPO_PUBLIC_SENTRY_DSN` | Reserved; nothing reads it yet (see below)                                         |

**Nothing in `extra` is secret.** It ships inside the binary and inside every update, so anyone
with the app can read it. API keys that must stay private belong behind your own backend.

Because the three build profiles use different bundle identifiers, dev, preview and production
builds can all be installed on one device at the same time.

## No native bridge

This template is deliberately pure managed / CNG:

- There is no `ios/` or `android/` directory, and **`npx expo prebuild` is not part of any
  workflow here.** Native projects are generated by EAS Build (or `expo run:*`) from
  `app.config.ts` and are disposable.
- No custom native modules, and no config plugin that requires hand-written native code.
- Native behaviour is configured in `app.config.ts`, through Expo's own plugins.

That is a real constraint, not a shortcut: it keeps upgrades to "bump the SDK and re-run the
build" instead of merging three years of Gradle and Podfile edits by hand. If you ever do need a
native module, add it, then take a development build — you do not have to abandon CNG to do it.

### Where to add a crash reporter later

`@sentry/react-native` is **not** installed. Its config plugin wires up native build phases for
dSYM/ProGuard upload, which is exactly the kind of native setup this template stays clear of. If
you want it:

1. `npx expo install @sentry/react-native` and add its plugin to `app.config.ts`.
2. Read `EXPO_PUBLIC_SENTRY_DSN` (already plumbed through `.env.example`, `extra` and
   `src/lib/env.ts`) and pass it to `Sentry.init`.
3. From then on you need a development build rather than Expo Go, and `eas build` will run the
   extra native steps. Nothing else in this template has to change.

A lighter alternative that needs no native code: catch errors in the `ErrorBoundary` exported from
`src/app/_layout.tsx` and `POST` them to your own endpoint with `apiRequest`.

## EAS build and update basics

```sh
npm install --global eas-cli
eas login
eas init                                  # writes your project ID

eas build --profile development --platform ios     # dev client, internal distribution
eas build --profile preview --platform android     # APK / simulator build for testers
eas build --profile production --platform all      # store build, version auto-incremented

eas update --channel preview --message "Fix the explore tab" --environment preview
```

`runtimeVersion` uses the `fingerprint` policy, which hashes the native dependency graph. An
update can only land on a binary with a matching fingerprint, so a JS update can never reach a
build that lacks the native code it calls into. Add a native module and you need a new binary, not
an update — which is the correct and safe answer.

Full walkthrough, including store submission and deploying the web build: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Testing

`jest-expo` is the preset, because it provides the Babel transform, React Native module mocks and
the asset/platform-extension resolution Metro does. Two things to know:

- `render` from `@testing-library/react-native` v14 is **async**. `await render(...)`, or queries
  fail with "render function has not been called".
- `jest.setup.js` mocks `expo-constants` and `expo-updates`, which have no manifest or native
  module under Jest. The `expo-constants` mock supplies the same `extra` block `app.config.ts`
  produces, so module-level validation in `src/lib/env.ts` stays switched on during tests.

The suite in `src/lib/__tests__` and `src/components/__tests__` covers config validation, the fetch
wrapper's error and parse paths, the retry policy, and the loading/success/error states of a
component that fetches.

## Licence

MIT — see [LICENSE](LICENSE).
