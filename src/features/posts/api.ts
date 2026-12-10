import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

import { apiRequest } from "@/lib/api-client";

/**
 * A worked example of the data layer: schema, fetcher, and reusable query options in one file
 * per feature. Delete this directory when you start your own app — it talks to
 * jsonplaceholder.typicode.com, the default `EXPO_PUBLIC_API_URL`.
 */

export const postSchema = z.object({
  id: z.number().int().positive(),
  userId: z.number().int().positive(),
  title: z.string().min(1),
  body: z.string(),
});

export const postListSchema = z.array(postSchema);

export type Post = z.infer<typeof postSchema>;

export function fetchPosts(signal?: AbortSignal): Promise<Post[]> {
  return apiRequest("/posts", { schema: postListSchema, signal });
}

/**
 * `queryOptions` keeps the key and the fetcher together, so the key can never drift from the data
 * it names, and `useQuery`/`prefetchQuery`/`setQueryData` all stay typed off the same definition.
 */
export const postsQuery = queryOptions({
  queryKey: ["posts"] as const,
  queryFn: ({ signal }) => fetchPosts(signal),
});
