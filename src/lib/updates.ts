import * as Updates from "expo-updates";

/**
 * Manual EAS Update check.
 *
 * `app.config.ts` leaves `checkAutomatically` at its default (`ON_LOAD`), so a new update is
 * normally picked up in the background on launch and applied the next time the app starts. Call
 * this when you want an update applied sooner — for example from a "restart to update" row in
 * settings, or after the app has been backgrounded for a long time.
 *
 * Returns `false` without touching the network when updates are not active: in the dev client,
 * in Expo Go, and on web. `Updates.isEnabled` covers all three, which is why there is no
 * `__DEV__` check here.
 */
export async function checkForUpdateAndReload(): Promise<boolean> {
  if (!Updates.isEnabled) {
    return false;
  }

  const check = await Updates.checkForUpdateAsync();
  if (!check.isAvailable) {
    return false;
  }

  await Updates.fetchUpdateAsync();
  // Replaces the running JS bundle. Anything unsaved in memory is lost, so only call this at a
  // point where that is acceptable.
  await Updates.reloadAsync();
  return true;
}

/** Useful in a debug/settings screen to show exactly which bundle is running. */
export function describeRunningUpdate(): string {
  if (!Updates.isEnabled) {
    return "Updates disabled (development build or web)";
  }
  if (Updates.isEmbeddedLaunch) {
    return `Embedded bundle (runtime ${Updates.runtimeVersion ?? "unknown"})`;
  }
  return `Update ${Updates.updateId ?? "unknown"} on channel ${Updates.channel ?? "none"}`;
}
