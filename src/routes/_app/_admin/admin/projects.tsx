import { createFileRoute } from "@tanstack/react-router";

import AdminProjects from "@/pages/admin/Projects";

export const Route = createFileRoute("/_app/_admin/admin/projects")({
  component: AdminProjects,
});
