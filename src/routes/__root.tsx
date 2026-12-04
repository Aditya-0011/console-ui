import { Suspense, lazy } from "react";
import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";

import type { authStore } from "@/lib/auth";
import NotFound from "@/pages/NotFound";

type RouterContext = {
  auth: typeof authStore;
};

const Devtools = import.meta.env.DEV
  ? lazy(() => import("@/components/Devtools"))
  : null;

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootComponent() {
  return (
    <>
      <Outlet />
      {Devtools && (
        <Suspense fallback={null}>
          <Devtools />
        </Suspense>
      )}
    </>
  );
}
