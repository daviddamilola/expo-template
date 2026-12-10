import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react-native";
import type { ReactNode } from "react";

import { PostsPreview } from "@/components/posts-preview";

const clients: QueryClient[] = [];

/**
 * `render` is async in @testing-library/react-native 14 — it awaits React's concurrent render
 * internally. Forgetting the `await` fails with "render function has not been called", which is
 * easy to carry over from v12/v13 examples.
 */
function renderWithQueryClient(ui: ReactNode) {
  // One client per test. Retries are off because the retry policy is covered in
  // api-client.test.ts and leaving it on would make the failure test wait out three
  // exponential-backoff rounds. `gcTime: 0` matters for a different reason: the default
  // five-minute garbage-collection timer keeps Node's event loop alive, so Jest hangs at the end
  // of the run instead of exiting.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  clients.push(queryClient);

  return render(<QueryClientProvider client={queryClient}>{ui}</QueryClientProvider>);
}

function mockJsonResponse(body: unknown, init: { ok?: boolean; status?: number } = {}) {
  jest.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: init.ok ?? true,
    status: init.status ?? 200,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response);
}

describe("PostsPreview", () => {
  afterEach(() => {
    while (clients.length > 0) {
      clients.pop()?.clear();
    }
    jest.restoreAllMocks();
  });

  it("shows the loading state before the request settles", async () => {
    // A deferred, not a promise that never settles: an unsettled request leaves the component
    // suspended on an open handle and Jest will not exit.
    let settle: (() => void) | undefined;
    jest.spyOn(globalThis, "fetch").mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          settle = () =>
            resolve({
              ok: true,
              status: 200,
              json: async () => [],
              text: async () => "[]",
            } as unknown as Response);
        }),
    );

    const { unmount } = await renderWithQueryClient(<PostsPreview />);

    expect(screen.getByText("From the API")).toBeVisible();
    expect(screen.getByText("Loading…")).toBeVisible();

    await unmount();
    settle?.();
  });

  it("renders only the first three post titles once the request resolves", async () => {
    mockJsonResponse(
      Array.from({ length: 5 }, (_, index) => ({
        id: index + 1,
        userId: 1,
        title: `Post ${index + 1}`,
        body: "body",
      })),
    );

    await renderWithQueryClient(<PostsPreview />);

    expect(await screen.findByText("Post 1")).toBeVisible();
    expect(screen.getByText("Post 3")).toBeVisible();
    expect(screen.queryByText("Post 4")).toBeNull();
  });

  it("surfaces the error message when the API rejects the request", async () => {
    mockJsonResponse({}, { ok: false, status: 500 });

    await renderWithQueryClient(<PostsPreview />);

    expect(await screen.findByText(/failed with status 500/)).toBeVisible();
  });
});
