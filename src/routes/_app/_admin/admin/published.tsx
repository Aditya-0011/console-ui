import { createFileRoute } from "@tanstack/react-router";

import { validatePublishedSearch } from "@/lib/search";
import AdminPublished from "@/pages/admin/Published";

export const Route = createFileRoute("/_app/_admin/admin/published")({
  validateSearch: validatePublishedSearch,
  component: AdminPublished,
});
