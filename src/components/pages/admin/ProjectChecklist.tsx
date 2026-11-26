import { useId } from "react";

import { type Project } from "@/lib/objects";
import { projectIcon } from "@/lib/project-icons";

import { Checkbox } from "@/components/ui/checkbox";
import { FieldDescription, FieldLegend, FieldSet } from "@/components/ui/field";

export type ProjectAccess = {
  project_ids: number[];
  permission_ids: number[];
};

type ProjectChecklistProps = {
  projects: Project[];
  value: ProjectAccess;
  onChange: (value: ProjectAccess) => void;
  disabled?: boolean;
};

export function ProjectChecklist({
  projects,
  value,
  onChange,
  disabled = false,
}: ProjectChecklistProps) {
  const baseId = useId();
  const selectedProjects = new Set(value.project_ids);
  const selectedPermissions = new Set(value.permission_ids);

  const commit = (projectIds: Set<number>, permissionIds: Set<number>) => {
    const granted = projects.filter((p) => projectIds.has(p.id));
    onChange({
      project_ids: granted.map((p) => p.id),
      permission_ids: granted.flatMap((p) =>
        (p.permissions ?? [])
          .filter((permission) => permissionIds.has(permission.id))
          .map((permission) => permission.id),
      ),
    });
  };

  const toggleProject = (id: number, checked: boolean) => {
    const next = new Set(selectedProjects);
    if (checked) next.add(id);
    else next.delete(id);
    commit(next, selectedPermissions);
  };

  const togglePermission = (id: number, checked: boolean) => {
    const next = new Set(selectedPermissions);
    if (checked) next.add(id);
    else next.delete(id);
    commit(selectedProjects, next);
  };

  return (
    <FieldSet className="min-w-0">
      <FieldLegend variant="label">Project access</FieldLegend>
      {projects.length === 0 ? (
        <FieldDescription>
          No projects exist yet. Create one under Admin → Projects.
        </FieldDescription>
      ) : (
        <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
          {projects.map((project) => {
            const id = `${baseId}-${project.id}`;
            const Icon = projectIcon(project.icon);
            const permissions = project.permissions ?? [];
            const isGranted = selectedProjects.has(project.id);
            const showTools = isGranted && permissions.length > 0;
            const noneChecked =
              showTools &&
              !permissions.some((permission) =>
                selectedPermissions.has(permission.id),
              );
            const hintId = `${id}-hint`;
            return (
              <li key={project.id} className="flex flex-col gap-2">
                <div className="flex items-center gap-3">
                  <Checkbox
                    id={id}
                    checked={isGranted}
                    onCheckedChange={(checked) =>
                      toggleProject(project.id, checked)
                    }
                    disabled={disabled}
                  />
                  <label
                    htmlFor={id}
                    className="flex min-w-0 flex-1 items-center gap-2 text-sm"
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-4 shrink-0 text-lime-500"
                    />
                    <span className="min-w-0 truncate">{project.name}</span>
                    <span className="text-muted-foreground min-w-0 truncate font-mono text-xs">
                      {project.slug}
                    </span>
                  </label>
                </div>
                {showTools && (
                  <fieldset
                    className="ml-2 flex min-w-0 flex-col gap-2 border-l border-white/10 pl-5"
                    aria-describedby={noneChecked ? hintId : undefined}
                  >
                    <legend className="sr-only">{project.name} tools</legend>
                    {permissions.map((permission) => {
                      const permissionId = `${id}-permission-${permission.id}`;
                      return (
                        <div
                          key={permission.id}
                          className="flex items-center gap-3"
                        >
                          <Checkbox
                            id={permissionId}
                            checked={selectedPermissions.has(permission.id)}
                            onCheckedChange={(checked) =>
                              togglePermission(permission.id, checked)
                            }
                            disabled={disabled}
                          />
                          <label
                            htmlFor={permissionId}
                            title={permission.description || undefined}
                            className="flex min-w-0 flex-1 items-center gap-2 text-sm"
                          >
                            <span className="min-w-0 truncate">
                              {permission.name}
                            </span>
                            <span className="text-muted-foreground min-w-0 truncate font-mono text-xs">
                              {permission.slug}
                            </span>
                          </label>
                        </div>
                      );
                    })}
                    {noneChecked && (
                      <p
                        id={hintId}
                        className="text-muted-foreground text-xs text-pretty"
                      >
                        No tools selected. They can open {project.name} but
                        won&apos;t be able to use any tool in it.
                      </p>
                    )}
                  </fieldset>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </FieldSet>
  );
}
