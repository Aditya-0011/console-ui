import { useId, useState } from "react";
import { useForm } from "@tanstack/react-form";

import { Pencil, Plus, Save, X } from "lucide-react";

import { useDataMutation } from "@/api/handler";
import {
  accessTokenFormSchema,
  parseFolders,
  type AccessToken,
  type AccessTokenForm,
  type CreateAccessTokenRequest,
  type CreateAccessTokenResponse,
  type SimpleResponse,
  type UpdateAccessTokenRequest,
} from "@/lib/objects";
import {
  accentActionClass,
  cancelButtonClass,
  formDialogClass,
  inputClass,
  primaryButtonClass,
  submitButtonClass,
} from "@/lib/styles";
import { defaultScopes, folderScopes, usesFolders } from "@/lib/token-scopes";
import type { McpApp } from "@/lib/types";

import { IconTooltip } from "@/components/IconTooltip";
import {
  ExpiryField,
  FolderFields,
  ScopeFields,
} from "@/components/pages/mcp/AccessFields";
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
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type TokenDialogProps = {
  apps: McpApp[];
  token?: AccessToken;
  disabled?: boolean;
  onCreated?: (secret: string) => void;
};

function initialValues(
  token: AccessToken | undefined,
  apps: readonly McpApp[],
): AccessTokenForm {
  const folders = token?.folders ?? [];
  return {
    name: token?.name ?? "",
    scopes: token?.scopes ?? defaultScopes(apps),
    limited: folders.length > 0,
    folders: folders.join("\n"),
    expires_in_days: 90,
  };
}

export function TokenDialog({
  apps,
  token,
  disabled,
  onCreated,
}: TokenDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {token ? (
        <IconTooltip label={token.client_id ? "Edit Access" : "Edit Token"}>
          <DialogTrigger
            render={
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Edit ${token.name}`}
                className={accentActionClass}
              />
            }
          >
            <Pencil aria-hidden="true" />
          </DialogTrigger>
        </IconTooltip>
      ) : (
        <DialogTrigger
          render={<Button disabled={disabled} className={primaryButtonClass} />}
        >
          <Plus data-icon="inline-start" aria-hidden="true" />
          Create Token
        </DialogTrigger>
      )}
      <DialogContent className={formDialogClass} showCloseButton={false}>
        <TokenForm
          apps={apps}
          token={token}
          onCreated={onCreated}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function TokenForm({
  apps,
  token,
  onCreated,
  onDone,
}: Pick<TokenDialogProps, "apps" | "token" | "onCreated"> & {
  onDone: () => void;
}) {
  const id = useId();

  const create = useDataMutation<
    CreateAccessTokenRequest,
    CreateAccessTokenResponse
  >("auth", "/tokens/add", false, { invalidateKey: [["tokens"]] });
  const update = useDataMutation<UpdateAccessTokenRequest, SimpleResponse>(
    "auth",
    "/tokens/edit",
    false,
    { invalidateKey: [["tokens"]] },
  );
  const isPending = create.isPending || update.isPending;

  const {
    Field: FormField,
    Subscribe,
    handleSubmit,
  } = useForm({
    defaultValues: initialValues(token, apps),
    validators: { onSubmit: accessTokenFormSchema(folderScopes(apps)) },
    onSubmit: async ({ value }) => {
      const body = {
        name: value.name.trim(),
        scopes: value.scopes,
        folders:
          value.limited && usesFolders(apps, value.scopes)
            ? parseFolders(value.folders)
            : [],
      };
      try {
        if (token) {
          await update.mutateAsync({ id: token.id, ...body });
          onDone();
        } else {
          const response = await create.mutateAsync({
            ...body,
            expires_in_days: value.expires_in_days,
          });
          onDone();
          onCreated?.(response.secret);
        }
      } catch {
        return;
      }
    },
  });

  return (
    <form
      noValidate
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault();
        void handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {token ? "Edit" : "Create"}{" "}
          <span className="text-lime-500">
            {token?.client_id ? "access" : "token"}
          </span>
        </DialogTitle>
        <DialogDescription>
          {token
            ? `Changes apply to the ${token.client_id ? "app" : "client"}'s next request.`
            : "The token is shown once, right after it is created."}
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className="max-h-[60vh] overflow-y-auto p-1">
        <FormField
          name="name"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={`${id}-name`}>Name</FieldLabel>
                <Input
                  id={`${id}-name`}
                  name={field.name}
                  autoComplete="off"
                  placeholder="Laptop assistant"
                  maxLength={60}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  disabled={isPending}
                  required
                  className={inputClass}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            );
          }}
        />

        <FormField
          name="scopes"
          children={(field) => (
            <ScopeFields
              apps={apps}
              value={field.state.value}
              onChange={field.handleChange}
              errors={field.state.meta.errors}
              disabled={isPending}
            />
          )}
        />

        <Subscribe selector={(state) => usesFolders(apps, state.values.scopes)}>
          {(showFolders) =>
            showFolders && (
              <FormField
                name="limited"
                children={(limited) => (
                  <FormField
                    name="folders"
                    children={(folders) => (
                      <FolderFields
                        limited={limited.state.value}
                        onLimitedChange={limited.handleChange}
                        value={folders.state.value}
                        onChange={folders.handleChange}
                        onBlur={folders.handleBlur}
                        errors={folders.state.meta.errors}
                        disabled={isPending}
                      />
                    )}
                  />
                )}
              />
            )
          }
        </Subscribe>

        {!token && (
          <FormField
            name="expires_in_days"
            children={(field) => (
              <ExpiryField
                value={field.state.value}
                onChange={field.handleChange}
                disabled={isPending}
              />
            )}
          />
        )}
      </FieldGroup>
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
          {token
            ? isPending
              ? "Saving…"
              : token.client_id
                ? "Save Access"
                : "Save Token"
            : isPending
              ? "Creating…"
              : "Create Token"}
        </Button>
      </DialogFooter>
    </form>
  );
}
