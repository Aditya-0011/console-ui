import { createFileRoute, redirect } from "@tanstack/react-router";

import { AdminRoute } from "@/layouts/Admin";
import { isAdmin, isSessionPending } from "@/lib/auth";

export const Route = createFileRoute("/_app/_admin")({
  beforeLoad: ({ context }) => {
    const auth = context.auth.getSnapshot();
    if (isSessionPending(auth)) return;
    if (!isAdmin(auth.identity)) throw redirect({ to: "/" });
  },
  component: AdminRoute,
});
