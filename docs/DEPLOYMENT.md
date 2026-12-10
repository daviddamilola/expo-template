# Deployment

Three separate things ship from this repo:

1. **Native binaries** — built by EAS Build from `eas.json`, submitted with EAS Submit.
2. **JavaScript updates** — published with EAS Update, applied to binaries already installed.
3. **The web build** — a static site produced by `npx expo export --platform web`.

Figures for Expo's plans change; everything in the [Costs](#costs-and-the-free-tier) section was
read off [expo.dev/pricing](https://expo.dev/pricing) and should be re-checked before you plan
around it.

## 0. One-time setup

```sh
npm install --global eas-cli
eas login
eas whoami
eas init            # creates the project on expo.dev and prints its ID
```

`eas init` writes the project ID into your config. This template reads it from the
`EAS_PROJECT_ID` environment variable with a documented placeholder fallback, so put the real
value in `.env.local` (and in your CI secrets) rather than committing it:

```sh
EAS_PROJECT_ID=1a2b3c4d-....
```

The same ID appears in `updates.url` (`https://u.expo.dev/<projectId>`) and in
`extra.eas.projectId`. Both are derived from that one variable in `app.config.ts`.

## 1. EAS Build

`eas.json` defines three profiles. All three inherit `base`, which pins Node to 24.24.0 so cloud
builds match `.nvmrc`.

| Profile       | `APP_ENV`     | Distribution | Android    | iOS       | Notes                                  |
| ------------- | ------------- | ------------ | ---------- | --------- | -------------------------------------- |
| `development` | `development` | internal     | APK        | simulator | `developmentClient: true` — dev client |
| `preview`     | `preview`     | internal     | APK        | simulator | Release JS, installable by testers     |
| `production`  | `production`  | store        | app-bundle | device    | `autoIncrement: true`                  |

```sh
eas build --profile development --platform ios
eas build --profile development --platform android
eas build --profile preview --platform all
eas build --profile production --platform all
```

Things worth knowing:

- **`development` gives you a dev client**, not a finished app: it loads JS from your Metro server
  but contains your project's native modules, so it replaces Expo Go as soon as you add a library
  Expo Go does not bundle.
- **`preview` is for humans who are not you.** Internal distribution means an install link or an
  ad-hoc/`.apk` download rather than a store review. The iOS profile builds for the simulator,
  which is free to distribute; switch to `"simulator": false` and register devices with
  `eas device:create` when you want it on real hardware.
- **`appVersionSource: "remote"`** (in `eas.json`'s `cli` block) means EAS owns the build number.
  Combined with `autoIncrement: true` on `production`, you never hand-edit `ios.buildNumber` or
  `android.versionCode`, and you never get an App Store rejection for reusing one.
- **No prebuild.** EAS generates the native projects from `app.config.ts` on its builders. Do not
  run `npx expo prebuild` and commit the output — that converts this into a bare project and you
  own the native files from then on.
- **Credentials.** Let EAS manage signing the first time (`eas build` offers to generate a
  keystore and an iOS distribution certificate). They are stored on expo.dev and reused.

### Building locally instead

```sh
eas build --platform android --local
eas build --platform ios --local
```

Same `eas.json` profiles, same output, but the build runs on your machine: no queue, no plan
build-time limit. You supply the toolchain yourself — Node and Yarn, the Android SDK and NDK for
Android, and Xcode, CocoaPods and fastlane for iOS. The local build still contacts Expo's servers
to resolve the project slug and download managed credentials, so you still need `eas login`.
Expo's docs do not state whether a `--local` build counts against a plan's build allowance; check
current pricing if that matters to you.

## 2. EAS Submit

```sh
eas submit --platform android --profile production --latest
eas submit --platform ios --profile production --latest
```

`--latest` takes the most recent finished build for that platform. The `submit.production` block
in `eas.json` holds the store metadata, and three values in it are placeholders you must replace:

```json
"ios": {
  "appleId": "APPLE_ID_PLACEHOLDER",
  "ascAppId": "ASC_APP_ID_PLACEHOLDER",
  "appleTeamId": "APPLE_TEAM_ID_PLACEHOLDER"
}
```

- `appleId` — the Apple ID email of the account with App Store Connect access.
- `ascAppId` — the app's numeric App Store Connect ID, from the app's URL there.
- `appleTeamId` — the 10-character team ID from the Apple Developer portal.

Android submission needs a Google Play service-account JSON key; add it as
`android.serviceAccountKeyPath` or, better, an EAS secret so it is not in the repo. The profile
submits to the `internal` track with `releaseStatus: "draft"`, which means nothing reaches users
until you promote it in the Play Console. Change it deliberately.

## 3. EAS Update (over-the-air)

Update your app's JavaScript and assets without a store review. What you cannot change this way is
native code — see the fingerprint note below.

```sh
eas update --channel preview --message "Fix the explore tab" --environment preview
eas update --channel production --message "Copy fixes" --environment production
```

The `--environment` flag is required from SDK 55 onward; it selects which EAS environment's
variables are used when the update is bundled.

How the pieces fit:

- Each **build** is stamped with a **channel** (`channel` in its `eas.json` profile).
- Publishing with `--channel <name>` pushes to the **branch** that channel points at (by default a
  branch of the same name).
- A running app checks `updates.url` for the newest update on its channel whose **runtime version**
  matches its own.

`app.config.ts` sets `runtimeVersion: { policy: "fingerprint" }`. The fingerprint is a hash of the
project's native dependency graph, so:

- A JS-only change keeps the same fingerprint, and an update reaches existing builds.
- Adding or upgrading a native module changes the fingerprint, and the update is simply not
  offered to older binaries. You ship a new build instead. This is the point: the alternative
  policies (`appVersion`, `sdkVersion`) will happily hand a binary JS that calls into native code
  it does not contain, which crashes on launch.

`fallbackToCacheTimeout: 0` means startup never waits on the network. The update downloads in the
background and is applied on the next launch. `src/lib/updates.ts` has
`checkForUpdateAndReload()` if you want a "restart to update" affordance that applies it sooner,
and `describeRunningUpdate()` for a debug screen.

Useful inspection commands:

```sh
eas update:list --branch production
eas channel:list
eas branch:list
eas update:roll-back-to-embedded --channel production   # emergency: back to the bundled JS
```

Keep in mind that an update is permanent until superseded — there is no "unpublish". Rolling back
means publishing something newer, which is why `roll-back-to-embedded` exists.

## 4. The web build

```sh
npx expo export --platform web
```

Output goes to `dist/`. `app.config.ts` sets `web.output: "static"`, so every route is prerendered
to HTML and the result is a plain static site — no Node runtime needed.

Expect roughly this:

```
dist/
  index.html
  explore.html
  +not-found.html
  _sitemap.html
  _expo/static/js/web/*.js
  _expo/static/css/*.css
  assets/...
```

Two quirks to be aware of:

- Routes inside a group are emitted twice — once at the clean URL (`/explore`) and once under the
  group (`/(tabs)/explore`). The clean URLs are the ones to link to; the duplicates are harmless,
  though a host that dislikes parentheses in paths may complain.
- `+not-found.html` is a real page, not a host-level 404 handler. Point your host's 404 at it (see
  below) or deep links to missing routes will show the host's own error page.

### Vercel

```sh
npm install --global vercel
npx expo export --platform web
vercel deploy --prebuilt dist      # or: vercel deploy dist
```

For a Git-connected project, set Build Command to `yarn expo export --platform web` and Output
Directory to `dist`. Add a `vercel.json` to route unknown paths at the not-found page:

```json
{
  "routes": [{ "src": "/(.*)", "status": 404, "dest": "/+not-found.html" }]
}
```

### Netlify

```sh
npx expo export --platform web
npx netlify-cli deploy --dir dist --prod
```

Or commit a `netlify.toml`:

```toml
[build]
  command = "yarn expo export --platform web"
  publish = "dist"

[[redirects]]
  from = "/*"
  to = "/+not-found.html"
  status = 404
```

### Cloudflare Pages

```sh
npx expo export --platform web
npx wrangler pages deploy dist
```

For a Git-connected project: build command `yarn expo export --platform web`, output directory
`dist`. Cloudflare Pages serves `dist/404.html` for unmatched paths, so either rename
`+not-found.html` to `404.html` after the export or add a `_routes.json`.

### If you add API routes or server data loaders

Those need a server, so switch `web.output` to `"server"` in `app.config.ts`. `expo export` then
emits a `dist/server` directory as well, and you deploy it as a Node app (or via Expo's own
hosting, `eas deploy`) rather than to a static bucket.

## Costs and the free tier

Read from [expo.dev/pricing](https://expo.dev/pricing) in December 2026. Verify before relying on
any of it.

The **Free** plan ($0) includes:

- **Up to 15 Android and 15 iOS builds**, at **low priority** — the lowest queue tier, where waits
  can exceed 90 minutes at busy times. The plan also caps a single build at **45 minutes**.
- **EAS Update for 1,000 monthly active users**, with 100 GiB of edge bandwidth and 20 GiB of
  storage. There is no overage on the free plan, so that is a ceiling rather than a soft limit.
- **EAS Submit** to both stores, which is included on every plan.

What that means in practice:

- 15 builds per platform does not go far once you are iterating on native configuration, and queue
  waits make a slow loop slower. `eas build --local` sidesteps both at the cost of installing
  Xcode and the Android SDK yourself, and it is the sensible default for a side project.
- 1,000 MAUs is generous for a pre-launch app and small for a launched one. Watch it before it
  bites.
- A paid plan buys queue priority, a longer build timeout, more builds and MAU overage. Check the
  current pricing page for the tiers and numbers; they move.
- The web build costs nothing to host. Vercel, Netlify and Cloudflare Pages all have free tiers
  comfortably large for a static Expo export.

Store accounts are a separate cost and not Expo's: Apple Developer Program is a yearly fee, Google
Play Console a one-off registration fee.
