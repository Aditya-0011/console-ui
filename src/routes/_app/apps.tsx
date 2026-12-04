import { createFileRoute, redirect } from "@tanstack/react-router";

import { isSessionPending } from "@/lib/auth";

export const Route = createFileRoute("/_app/apps")({
  beforeLoad: ({ context }) => {
    if (isSessionPending(context.auth.getSnapshot())) return;
    throw redirect({ to: "/" });
  },
});
