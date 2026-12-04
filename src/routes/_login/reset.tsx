import { createFileRoute } from "@tanstack/react-router";

import Reset from "@/pages/Reset";

export const Route = createFileRoute("/_login/reset")({
  component: Reset,
});
