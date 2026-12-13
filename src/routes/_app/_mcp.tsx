import { createFileRoute, redirect } from "@tanstack/react-router";

import { McpRoute } from "@/layouts/Admin";
import { canUseMcp, isSessionPending } from "@/lib/auth";

export const Route = createFileRoute("/_app/_mcp")({
  beforeLoad: ({ context }) => {
    const auth = context.auth.getSnapshot();
    if (isSessionPending(auth)) return;
    if (!canUseMcp(auth.identity)) throw redirect({ to: "/" });
  },
  component: McpRoute,
});
