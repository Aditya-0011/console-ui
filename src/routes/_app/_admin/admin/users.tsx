import { createFileRoute } from "@tanstack/react-router";

import AdminUsers from "@/pages/admin/Users";

export const Route = createFileRoute("/_app/_admin/admin/users")({
  component: AdminUsers,
});
