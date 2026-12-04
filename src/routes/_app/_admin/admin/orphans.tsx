import { createFileRoute } from "@tanstack/react-router";

import AdminOrphans from "@/pages/admin/Orphans";

export const Route = createFileRoute("/_app/_admin/admin/orphans")({
  component: AdminOrphans,
});
