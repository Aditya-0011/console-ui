import { createFileRoute } from "@tanstack/react-router";

import Apps from "@/pages/Apps";

export const Route = createFileRoute("/_app/")({
  component: Apps,
});
