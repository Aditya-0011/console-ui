import { createFileRoute, redirect } from "@tanstack/react-router";

import { ApiKeyRoute } from "@/layouts/Admin";
import { canUseApiKey, isSessionPending } from "@/lib/auth";

export const Route = createFileRoute("/_app/_apiKey")({
  beforeLoad: ({ context }) => {
    const auth = context.auth.getSnapshot();
    if (isSessionPending(auth)) return;
    if (!canUseApiKey(auth.identity)) throw redirect({ to: "/" });
  },
  component: ApiKeyRoute,
});
