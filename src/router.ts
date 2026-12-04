import { createRouter } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen";
import { authStore } from "@/lib/auth";
import { PageLoading } from "@/components/PageLoading";
import { RenderError } from "@/components/ErrorBoundary";

export const router = createRouter({
  routeTree,
  context: { auth: authStore },
  defaultPreload: "intent",
  scrollRestoration: true,
  notFoundMode: "root",
  defaultPendingComponent: PageLoading,
  defaultErrorComponent: RenderError,
  defaultOnCatch: (error, info) => {
    console.error("Unhandled render error", error, info.componentStack);
  },
});

authStore.subscribe(() => {
  void router.invalidate();
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
