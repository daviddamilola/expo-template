import { Link } from "expo-router";
import { StyleSheet } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { ThemedView } from "@/components/themed-view";
import { Spacing } from "@/constants/theme";

/**
 * `+not-found` is expo-router's catch-all: any URL that matches no route renders this. Without it
 * the router falls back to its built-in `Unmatched` debug screen, which is useful in development
 * and wrong in production.
 */
export default function NotFoundScreen() {
  return (
    <ThemedView style={styles.container}>
      <ThemedText type="subtitle">This screen does not exist</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        The link you followed points at a route this app does not have.
      </ThemedText>
      <Link href="/" style={styles.link}>
        <ThemedText type="linkPrimary">Go to the home screen</ThemedText>
      </Link>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.two,
    padding: Spacing.four,
  },
  link: {
    marginTop: Spacing.three,
    paddingVertical: Spacing.three,
  },
});
