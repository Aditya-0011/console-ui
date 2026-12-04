import { createFileRoute } from "@tanstack/react-router";

import { validateRedirectSearch } from "@/lib/search";
import Welcome from "@/pages/Welcome";

export const Route = createFileRoute("/_welcome/welcome")({
  validateSearch: validateRedirectSearch,
  component: Welcome,
});
