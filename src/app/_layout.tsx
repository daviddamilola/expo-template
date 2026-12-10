import { QueryClientProvider } from "@tanstack/react-query";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import * as SplashScreen from "expo-splash-screen";
import { useState } from "react";
import { useColorScheme } from "react-native";

import { AnimatedSplashOverlay } from "@/components/animated-icon";
import { createQueryClient } from "@/lib/query-client";

// Keep the native splash up until the animated overlay in `AnimatedSplashOverlay` takes over,
// so there is never a blank frame between the two.
SplashScreen.preventAutoHideAsync();

/**
 * Root layout. Everything global belongs here: the query cache, the navigation theme, and the
 * route tree itself.
 *
 * Exporting `ErrorBoundary` (see the bottom of this file) from a layout makes expo-router catch
 * render errors thrown anywhere below it, instead of letting them hit the red screen in
 * development or crash the app in production.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();

  // Lazy `useState`, not a module-level singleton: the cache must survive re-renders but must
  // not be shared across app instances (a singleton leaks data between tests and, on web, between
  // server-rendered requests). A `useRef` would also work in older React, but reading
  // `ref.current` during render is rejected by the React Compiler lint rules this project enables.
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={colorScheme === "dark" ? DarkTheme : DefaultTheme}>
        <AnimatedSplashOverlay />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="+not-found" options={{ headerShown: true, title: "Not found" }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

// expo-router picks this export up automatically — no wrapper component needed. Re-exporting the
// library's default boundary keeps a working fallback with a retry button; swap it for your own
// component (it receives `{ error, retry }`) once you have a crash reporter to notify.
export { ErrorBoundary } from "expo-router";
