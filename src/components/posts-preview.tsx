import { useQuery } from "@tanstack/react-query";
import { StyleSheet, View } from "react-native";

import { postsQuery } from "@/features/posts/api";
import { Spacing } from "@/constants/theme";

import { ThemedText } from "./themed-text";
import { ThemedView } from "./themed-view";

const PREVIEW_COUNT = 3;

/**
 * Example consumer of the query + api-client layer. Shows the three states every screen that
 * fetches has to handle, which is the part templates usually leave out.
 */
export function PostsPreview() {
  const { data, isPending, isError, error } = useQuery(postsQuery);

  return (
    <ThemedView type="backgroundElement" style={styles.container}>
      <ThemedText type="smallBold">From the API</ThemedText>

      {isPending ? <ThemedText type="small">Loading…</ThemedText> : null}

      {isError ? (
        <ThemedText type="small" themeColor="textSecondary">
          {error instanceof Error ? error.message : "Request failed"}
        </ThemedText>
      ) : null}

      {data ? (
        <View style={styles.list}>
          {data.slice(0, PREVIEW_COUNT).map((post) => (
            <ThemedText key={post.id} type="small" themeColor="textSecondary" numberOfLines={1}>
              {post.title}
            </ThemedText>
          ))}
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: "stretch",
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three,
    borderRadius: Spacing.four,
  },
  list: {
    gap: Spacing.half,
  },
});
