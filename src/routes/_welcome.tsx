import { createFileRoute, redirect } from "@tanstack/react-router";

import { WelcomeLayout } from "@/layouts/Welcome";

export const Route = createFileRoute("/_welcome")({
  beforeLoad: ({ context }) => {
    const { isAuthenticated, isVerifying, identity } =
      context.auth.getSnapshot();
    if (!isAuthenticated) {
      if (!isVerifying) throw redirect({ to: "/login" });
      return;
    }
    if (!identity) {
      if (!isVerifying) throw redirect({ to: "/" });
      return;
    }
    if (!identity.must_change_password) throw redirect({ to: "/" });
  },
  component: WelcomeLayout,
});
