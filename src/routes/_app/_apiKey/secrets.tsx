import { createFileRoute, redirect } from "@tanstack/react-router";

import { isSessionPending } from "@/lib/auth";

export const Route = createFileRoute("/_app/_apiKey/secrets")({
  beforeLoad: ({ context }) => {
    if (isSessionPending(context.auth.getSnapshot())) return;
    throw redirect({ to: "/api-key" });
  },
});
