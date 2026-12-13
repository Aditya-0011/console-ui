import { createFileRoute } from "@tanstack/react-router";

import { validateConnectSearch } from "@/lib/search";
import Connect from "@/pages/Connect";

export const Route = createFileRoute("/_app/connect")({
  validateSearch: validateConnectSearch,
  component: Connect,
});
