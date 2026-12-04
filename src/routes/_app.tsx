import { createFileRoute, redirect } from "@tanstack/react-router";

import { RootLayout } from "@/layouts/Root";
import { loginSearch } from "@/lib/redirect";

export const Route = createFileRoute("/_app")({
  beforeLoad: ({ context, location }) => {
    const { isAuthenticated, isVerifying, identity, signedOut } =
      context.auth.getSnapshot();
    if (!isAuthenticated) {
      if (isVerifying) return;
      throw redirect({
        to: "/login",
        search: signedOut
          ? {}
          : loginSearch(location.pathname, location.searchStr),
      });
    }
    if (identity?.must_change_password) throw redirect({ to: "/welcome" });
  },
  component: RootLayout,
});
