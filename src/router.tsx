import { QueryClient, dehydrate, hydrate } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    // Hand off the server-side query cache to the client so useSuspenseQuery
    // reuses SSR data instead of refetching (which caused hydration mismatches
    // when the RSS feed changed between server and client fetches).
    dehydrate: (() => ({ queryClientState: dehydrate(queryClient) })) as never,
    hydrate: ((dehydrated: { queryClientState: unknown }) => {
      hydrate(queryClient, dehydrated.queryClientState as never);
    }) as never,
  });

  return router;
};
