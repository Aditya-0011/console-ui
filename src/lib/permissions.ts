import { Role, type Permission, type Project, type User } from "@/lib/types";

export const TOOLS_PROJECT_SLUG = "tools";
export const FOLIO_PERMISSION_SLUG = "folio";

export type ProjectPermissions = {
  project: Project;
  permissions: Permission[];
};

export function grantedPermissions(
  user: User,
  projectsById: Map<number, Project>,
): ProjectPermissions[] {
  const permissionIds = new Set(user.permission_ids ?? []);
  return user.project_ids.flatMap((projectId) => {
    const project = projectsById.get(projectId);
    const available = project?.permissions ?? [];
    if (!project || available.length === 0) return [];
    return [
      {
        project,
        permissions: available.filter((permission) =>
          permissionIds.has(permission.id),
        ),
      },
    ];
  });
}

export function canUseFolio(user: User, projects: Project[]): boolean {
  const tools = projects.find((p) => p.slug === TOOLS_PROJECT_SLUG);
  const folio = tools?.permissions?.find(
    (permission) => permission.slug === FOLIO_PERMISSION_SLUG,
  );
  if (!tools || !folio) return false;
  if (user.role === Role.Admin) return true;
  return (
    user.project_ids.includes(tools.id) &&
    (user.permission_ids ?? []).includes(folio.id)
  );
}
