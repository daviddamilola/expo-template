/**
 * `expo start` and `expo export` generate an `expo-env.d.ts` with this same reference, but that
 * file is gitignored — so on a fresh clone, or in CI, nothing pulls in Expo's ambient types and
 * `tsc --noEmit` fails on `import "@/global.css"` and on `process.env`. Keeping a tracked copy of
 * the reference here makes `yarn typecheck` work before any Expo command has been run.
 */
/// <reference types="expo/types" />
