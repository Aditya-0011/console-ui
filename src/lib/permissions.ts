import { Role, type Permission, type Project, type User } from "@/lib/types";

export const TOOLS_PROJECT_SLUG = "tools";
export const FOLIO_PERMISSION_SLUG = "folio";
export const FOLIO_PUBLISH_PERMISSION_SLUG = "folio-publish";

const PERMISSION_REQUIRES: Record<string, Record<string, string>> = {
  [TOOLS_PROJECT_SLUG]: {
    [FOLIO_PUBLISH_PERMISSION_SLUG]: FOLIO_PERMISSION_SLUG,
  },
};

export function requiredPermission(
  project: Project,
  permission: Permission,
): Permission | undefined {
  const slug = PERMISSION_REQUIRES[project.slug]?.[permission.slug];
  if (!slug) return undefined;
  return project.permissions?.find((candidate) => candidate.slug === slug);
}

export type PermissionEntry = {
  permission: Permission;
  depth: number;
  requires?: Permission;
};

export function orderedPermissions(project: Project): PermissionEntry[] {
  const all = project.permissions ?? [];
  const parents = new Map(
    all.map((permission) => [
      permission.id,
      requiredPermission(project, permission),
    ]),
  );
  const entries: PermissionEntry[] = [];
  const visit = (permission: Permission, depth: number) => {
    entries.push({ permission, depth, requires: parents.get(permission.id) });
    for (const child of all) {
      if (parents.get(child.id)?.id === permission.id) visit(child, depth + 1);
    }
  };
  for (const permission of all) {
    if (!parents.get(permission.id)) visit(permission, 0);
  }
  return entries;
}

export function prunePermissions(
  projects: Project[],
  projectIds: ReadonlySet<number>,
  permissionIds: ReadonlySet<number>,
): number[] {
  return projects
    .filter((project) => projectIds.has(project.id))
    .flatMap((project) => {
      const all = project.permissions ?? [];
      const granted = (permission: Permission): boolean => {
        if (!permissionIds.has(permission.id)) return false;
        const parent = requiredPermission(project, permission);
        return !parent || granted(parent);
      };
      return all.filter(granted).map((permission) => permission.id);
    });
}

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

export function canPublishFolio(user: User, projects: Project[]): boolean {
  if (!canUseFolio(user, projects)) return false;
  if (user.role === Role.Admin) return true;
  const tools = projects.find((p) => p.slug === TOOLS_PROJECT_SLUG);
  const publish = tools?.permissions?.find(
    (permission) => permission.slug === FOLIO_PUBLISH_PERMISSION_SLUG,
  );
  return Boolean(publish && (user.permission_ids ?? []).includes(publish.id));
}
