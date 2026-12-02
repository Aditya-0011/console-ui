import { useState } from "react";
import { useForm } from "@tanstack/react-form";

import { FolderKanban, Save, X } from "lucide-react";

import { useDataMutation } from "@/api/handler";
import {
  type Project,
  type SimpleResponse,
  type User,
  type UserProjectsRequest,
} from "@/lib/objects";
import { prunePermissions } from "@/lib/permissions";
import {
  accentActionClass,
  cancelButtonClass,
  formDialogClass,
  lockedActionClass,
  submitButtonClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { LockedButton } from "@/components/ConfirmButton";
import { IconTooltip } from "@/components/IconTooltip";
import {
  ProjectChecklist,
  type ProjectAccess,
} from "@/components/pages/admin/ProjectChecklist";

type EditProjectsDialogProps = {
  user: User;
  projects: Project[];
  disabled: boolean;
  disabledReason?: string;
};

export function EditProjectsDialog({
  user,
  projects,
  disabled,
  disabledReason,
}: EditProjectsDialogProps) {
  const [open, setOpen] = useState(false);
  const label = `Edit project access for ${user.email}`;
  const initialAccess: ProjectAccess = {
    project_ids: user.project_ids,
    permission_ids: prunePermissions(
      projects,
      new Set(user.project_ids),
      new Set(user.permission_ids ?? []),
    ),
  };

  const { mutate, isPending } = useDataMutation<
    UserProjectsRequest,
    SimpleResponse
  >("auth", "/admin/users/projects", false, {
    invalidateKey: [["admin", "users"]],
    onSuccess: (response) => {
      toast.success(response.message || "Project access updated");
      setOpen(false);
    },
  });

  const {
    Field: FormField,
    handleSubmit,
    reset,
  } = useForm({
    defaultValues: initialAccess,
    onSubmit: ({ value }) => {
      mutate({
        target_user_id: user.id,
        project_ids: value.project_ids,
        permission_ids: value.permission_ids,
      });
    },
  });

  if (disabledReason) {
    return (
      <LockedButton
        icon={<FolderKanban aria-hidden="true" />}
        label="Project Access"
        ariaLabel={label}
        reason={disabledReason}
        className={accentActionClass}
      />
    );
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (isOpen) reset(initialAccess);
        setOpen(isOpen);
      }}
    >
      <IconTooltip label="Project Access">
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              disabled={disabled}
              focusableWhenDisabled
              aria-label={label}
              className={cn(accentActionClass, lockedActionClass)}
            />
          }
        >
          <FolderKanban aria-hidden="true" />
        </DialogTrigger>
      </IconTooltip>
      <DialogContent className={formDialogClass} showCloseButton={false}>
        <form
          noValidate
          className="grid gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmit();
          }}
        >
          <DialogHeader>
            <DialogTitle>
              Project <span className="text-lime-500">access</span>
            </DialogTitle>
            <DialogDescription>
              Choose which apps and tools{" "}
              <span className="wrap-anywhere text-white">{user.email}</span> can
              open. This replaces their current access.
            </DialogDescription>
          </DialogHeader>
          <FormField
            name="project_ids"
            children={(projectsField) => (
              <FormField
                name="permission_ids"
                children={(permissionsField) => (
                  <ProjectChecklist
                    projects={projects}
                    value={{
                      project_ids: projectsField.state.value,
                      permission_ids: permissionsField.state.value,
                    }}
                    onChange={(next) => {
                      projectsField.handleChange(next.project_ids);
                      permissionsField.handleChange(next.permission_ids);
                    }}
                    disabled={isPending}
                  />
                )}
              />
            )}
          />
          <DialogFooter>
            <DialogClose
              render={
                <Button
                  type="button"
                  variant="outline"
                  className={cancelButtonClass}
                />
              }
            >
              <X className="size-4" aria-hidden="true" />
              Cancel
            </DialogClose>
            <Button
              type="submit"
              disabled={isPending}
              className={submitButtonClass}
            >
              <Save className="size-4" aria-hidden="true" />
              {isPending ? "Saving…" : "Save Access"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
