import AppTabs from "@/components/app-tabs";

/**
 * The tab bar lives in its own group so the root layout can be a stack. That gives us somewhere
 * to put `+not-found` and any future modal or auth screen that should cover the tabs rather than
 * appear as one of them.
 *
 * `AppTabs` has a `.web.tsx` variant: native tabs on iOS/Android, a custom header-style tab list
 * on web. Metro picks the right one by platform extension.
 */
export default function TabsLayout() {
  return <AppTabs />;
}
