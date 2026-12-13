import { useId, useState } from "react";
import { useForm } from "@tanstack/react-form";

import { Pencil, Plus, Save, X } from "lucide-react";

import { useDataMutation } from "@/api/handler";
import { useAuth } from "@/contexts/AuthContext";
import {
  AccessTokenFormSchema,
  parseFolders,
  TOKEN_EXPIRY_DAYS,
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
  selectContentClass,
  selectTriggerClass,
  submitButtonClass,
} from "@/lib/styles";
import { PUBLISH_SCOPE, TOKEN_SCOPES } from "@/lib/token-scopes";
import { cn } from "@/lib/utils";

import { IconTooltip } from "@/components/IconTooltip";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type TokenDialogProps = {
  token?: AccessToken;
  disabled?: boolean;
  onCreated?: (secret: string) => void;
};

function initialValues(token: AccessToken | undefined): AccessTokenForm {
  const folders = token?.folders ?? [];
  return {
    name: token?.name ?? "",
    scopes: token?.scopes ?? ["folio.read"],
    limited: folders.length > 0,
    folders: folders.join("\n"),
    expires_in_days: 90,
  };
}

export function TokenDialog({ token, disabled, onCreated }: TokenDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {token ? (
        <IconTooltip label="Edit Token">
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
          token={token}
          onCreated={onCreated}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}

function TokenForm({
  token,
  onCreated,
  onDone,
}: Pick<TokenDialogProps, "token" | "onCreated"> & { onDone: () => void }) {
  const id = useId();
  const { canPublishNotes } = useAuth();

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

  const { Field: FormField, handleSubmit } = useForm({
    defaultValues: initialValues(token),
    validators: { onSubmit: AccessTokenFormSchema },
    onSubmit: async ({ value }) => {
      const body = {
        name: value.name.trim(),
        scopes: value.scopes,
        folders: value.limited ? parseFolders(value.folders) : [],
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
          <span className="text-lime-500">token</span>
        </DialogTitle>
        <DialogDescription>
          {token
            ? "Changes apply to the client's next request. The token itself stays the same."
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
            <FieldSet>
              <FieldLegend variant="label">Permissions</FieldLegend>
              <ul className="flex flex-col gap-3">
                {TOKEN_SCOPES.map((scope) => {
                  const checked = field.state.value.includes(scope.value);
                  const blocked =
                    scope.value === PUBLISH_SCOPE && !canPublishNotes;
                  const scopeId = `${id}-${scope.value}`;
                  return (
                    <li key={scope.value} className="flex items-start gap-3">
                      <Checkbox
                        id={scopeId}
                        className="mt-0.5"
                        checked={checked}
                        onCheckedChange={(next) =>
                          field.handleChange(
                            TOKEN_SCOPES.map((entry) => entry.value).filter(
                              (value) =>
                                value === scope.value
                                  ? next
                                  : field.state.value.includes(value),
                            ),
                          )
                        }
                        disabled={isPending || (blocked && !checked)}
                      />
                      <label
                        htmlFor={scopeId}
                        className={cn(
                          "flex min-w-0 flex-1 flex-col text-sm",
                          blocked && "text-muted-foreground",
                        )}
                      >
                        {scope.label}
                        <span className="text-muted-foreground text-xs">
                          {blocked
                            ? "Your account can't publish notes"
                            : scope.description}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              {!field.state.meta.isValid && (
                <FieldError errors={field.state.meta.errors} />
              )}
            </FieldSet>
          )}
        />

        <FormField
          name="limited"
          children={(limited) => (
            <FieldSet>
              <FieldLegend variant="label">Folders</FieldLegend>
              <div className="flex items-center gap-3">
                <Checkbox
                  id={`${id}-limited`}
                  checked={limited.state.value}
                  onCheckedChange={(next) => limited.handleChange(next)}
                  disabled={isPending}
                />
                <label htmlFor={`${id}-limited`} className="text-sm">
                  Limit to chosen folders
                </label>
              </div>
              {limited.state.value && (
                <FormField
                  name="folders"
                  children={(field) => {
                    const isInvalid = !field.state.meta.isValid;
                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel
                          htmlFor={`${id}-folders`}
                          className="sr-only"
                        >
                          Allowed folders
                        </FieldLabel>
                        <Textarea
                          id={`${id}-folders`}
                          name={field.name}
                          rows={3}
                          spellCheck={false}
                          placeholder={"AI\nWork/Ideas"}
                          value={field.state.value}
                          onBlur={field.handleBlur}
                          onChange={(e) => field.handleChange(e.target.value)}
                          aria-invalid={isInvalid}
                          aria-describedby={`${id}-folders-hint`}
                          disabled={isPending}
                          className={inputClass}
                        />
                        <FieldDescription id={`${id}-folders-hint`}>
                          One per line, spelled as in Folio. Subfolders are
                          included; everything else stays hidden.
                        </FieldDescription>
                        {isInvalid && (
                          <FieldError errors={field.state.meta.errors} />
                        )}
                      </Field>
                    );
                  }}
                />
              )}
            </FieldSet>
          )}
        />

        {!token && (
          <FormField
            name="expires_in_days"
            children={(field) => (
              <Field>
                <FieldLabel htmlFor={`${id}-expiry`}>Expires In</FieldLabel>
                <Select
                  value={String(field.state.value)}
                  onValueChange={(value) => field.handleChange(Number(value))}
                  disabled={isPending}
                >
                  <SelectTrigger
                    id={`${id}-expiry`}
                    className={selectTriggerClass}
                  >
                    <SelectValue>{field.state.value} days</SelectValue>
                  </SelectTrigger>
                  <SelectContent className={selectContentClass}>
                    <SelectGroup>
                      {TOKEN_EXPIRY_DAYS.map((days) => (
                        <SelectItem key={days} value={String(days)}>
                          {days} days
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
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
              : "Save Token"
            : isPending
              ? "Creating…"
              : "Create Token"}
        </Button>
      </DialogFooter>
    </form>
  );
}
