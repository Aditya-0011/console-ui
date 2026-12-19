import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";
import { toast } from "sonner";

import { Gauge, RotateCw, Save, X } from "lucide-react";

import {
  OFFLINE_MESSAGE,
  describeError,
  useDataMutation,
  useDataQuery,
} from "@/api/handler";
import {
  BYTES_PER_MB,
  FetchError,
  NoteQuotaFormSchema,
  PUBLISHED_KEY,
  QUOTA_KEY,
  megabytesToBytes,
  type NoteQuota,
  type NoteQuotaRequest,
  type TargetUserRequest,
  type User,
} from "@/lib/objects";
import {
  accentActionClass,
  cancelButtonClass,
  formDialogClass,
  inputClass,
  lockedActionClass,
  submitButtonClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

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
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Progress, ProgressLabel } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { LockedButton } from "@/components/ConfirmButton";
import { IconTooltip } from "@/components/IconTooltip";

const DEFAULT_MAX_NOTES = 500;
const DEFAULT_MAX_BYTES = 50 * BYTES_PER_MB;
const DEFAULT_MAX_PUBLISHED = 50;

const countFormat = new Intl.NumberFormat("en-US");
const mbFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

function formatMegabytes(bytes: number): string {
  const mb = bytes / BYTES_PER_MB;
  if (bytes > 0 && mb < 0.1) return "< 0.1";
  return mbFormat.format(mb);
}

function toMegabyteInput(bytes: number): string {
  return String(Math.round((bytes / BYTES_PER_MB) * 100) / 100);
}

function quotaErrorMessage(error: unknown): string {
  if (error instanceof FetchError) {
    if (error.status === 0) return OFFLINE_MESSAGE;
    if (error.status === 403) {
      return "You don't have permission to manage note quotas.";
    }
    if (error.status === 404) {
      return "This user wasn't found in Tools. Refresh the list and try again.";
    }
  }
  return describeError(error);
}

function usageTone(used: number, max: number): string {
  if (used >= max) return "[&_[data-slot=progress-indicator]]:bg-red-500";
  if (used >= max * 0.9)
    return "[&_[data-slot=progress-indicator]]:bg-amber-500";
  return "[&_[data-slot=progress-indicator]]:bg-lime-500";
}

function UsageBar({
  label,
  used,
  max,
  text,
}: {
  label: string;
  used: number;
  max: number;
  text: string;
}) {
  return (
    <Progress
      value={max > 0 ? Math.min(100, (used / max) * 100) : 0}
      aria-valuetext={text}
      className={cn(
        "gap-2 **:data-[slot=progress-track]:bg-white/10",
        usageTone(used, max),
      )}
    >
      <ProgressLabel className="text-muted-foreground text-xs font-normal">
        {label}
      </ProgressLabel>
      <span className="ml-auto text-xs text-white tabular-nums">{text}</span>
    </Progress>
  );
}

function QuotaHeader({ email }: { email: string }) {
  return (
    <DialogHeader>
      <DialogTitle>
        Note <span className="text-lime-500">quota</span>
      </DialogTitle>
      <DialogDescription>
        Limits for{" "}
        <span className="wrap-anywhere text-white" translate="no">
          {email}
        </span>{" "}
        in Tools → Folio. Defaults are 500 notes, 50 MB and 50 published notes.
      </DialogDescription>
    </DialogHeader>
  );
}

function CloseButton() {
  return (
    <DialogClose
      render={
        <Button type="button" variant="outline" className={cancelButtonClass} />
      }
    >
      <X className="size-4" aria-hidden="true" />
      Cancel
    </DialogClose>
  );
}

function QuotaForm({
  user,
  quota,
  canPublish,
  onSaved,
}: {
  user: User;
  quota: NoteQuota;
  canPublish: boolean;
  onSaved: () => void;
}) {
  const usedNotes = quota.used_notes ?? 0;
  const usedBytes = quota.used_bytes ?? 0;
  const maxNotes = quota.max_notes ?? DEFAULT_MAX_NOTES;
  const maxBytes = quota.max_bytes ?? DEFAULT_MAX_BYTES;
  const usedPublished = quota.used_published ?? 0;
  const maxPublished = quota.max_published ?? DEFAULT_MAX_PUBLISHED;

  const { mutateAsync, isPending } = useDataMutation<
    NoteQuotaRequest,
    NoteQuota
  >("tools", "/admin/folio/quota/edit", false, {
    invalidateKey: [QUOTA_KEY, PUBLISHED_KEY],
  });

  const { Field: FormField, handleSubmit } = useForm({
    defaultValues: {
      max_notes: String(maxNotes),
      max_mb: toMegabyteInput(maxBytes),
      max_published: String(maxPublished),
    },
    validators: { onSubmit: NoteQuotaFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await mutateAsync({
          target_user_id: user.id,
          max_notes: Number(value.max_notes.trim()),
          max_bytes: megabytesToBytes(value.max_mb.trim()),
          max_published: Number(value.max_published.trim()),
        });
        toast.success("Note quota updated");
        onSaved();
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
        handleSubmit();
      }}
    >
      <QuotaHeader email={user.email} />
      <section aria-label="Current usage" className="flex flex-col gap-3">
        <UsageBar
          label="Notes"
          used={usedNotes}
          max={maxNotes}
          text={`${countFormat.format(usedNotes)} / ${countFormat.format(maxNotes)} notes`}
        />
        <UsageBar
          label="Storage"
          used={usedBytes}
          max={maxBytes}
          text={`${formatMegabytes(usedBytes)} / ${formatMegabytes(maxBytes)} MB`}
        />
        <UsageBar
          label="Published"
          used={usedPublished}
          max={maxPublished}
          text={`${countFormat.format(usedPublished)} / ${countFormat.format(maxPublished)} published`}
        />
        {usedPublished > 0 && !canPublish && (
          <p className="text-muted-foreground flex flex-wrap items-center gap-x-2 text-xs">
            Still has public notes without the publishing permission.
            <Link
              to="/admin/published"
              search={{ user: user.id }}
              className="text-lime-500 underline-offset-2 hover:text-lime-400 hover:underline"
            >
              View Published Notes
            </Link>
          </p>
        )}
      </section>
      <FieldGroup className="grid gap-4 sm:grid-cols-2">
        <FormField
          name="max_notes"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            const next = Number(field.state.value);
            const isBelowUsage =
              !isInvalid && Number.isFinite(next) && next < usedNotes;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={`quota-notes-${user.id}`}>
                  Max notes
                </FieldLabel>
                <Input
                  id={`quota-notes-${user.id}`}
                  name={field.name}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  aria-describedby={
                    isBelowUsage ? `quota-notes-${user.id}-hint` : undefined
                  }
                  disabled={isPending}
                  required
                  className={cn(inputClass, "tabular-nums")}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
                {isBelowUsage && (
                  <FieldDescription
                    id={`quota-notes-${user.id}-hint`}
                    className="text-xs/normal text-amber-500"
                  >
                    Below current usage: no new notes until some are deleted.
                  </FieldDescription>
                )}
              </Field>
            );
          }}
        />
        <FormField
          name="max_mb"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            const next = Number(field.state.value) * BYTES_PER_MB;
            const isBelowUsage =
              !isInvalid && Number.isFinite(next) && next < usedBytes;
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={`quota-size-${user.id}`}>
                  Max size (MB)
                </FieldLabel>
                <Input
                  id={`quota-size-${user.id}`}
                  name={field.name}
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  aria-describedby={
                    isBelowUsage ? `quota-size-${user.id}-hint` : undefined
                  }
                  disabled={isPending}
                  required
                  className={cn(inputClass, "tabular-nums")}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
                {isBelowUsage && (
                  <FieldDescription
                    id={`quota-size-${user.id}-hint`}
                    className="text-xs/normal text-amber-500"
                  >
                    Below current usage: saving larger notes will fail.
                  </FieldDescription>
                )}
              </Field>
            );
          }}
        />
        <FormField
          name="max_published"
          children={(field) => {
            const isInvalid =
              field.state.meta.isTouched && !field.state.meta.isValid;
            const next = Number(field.state.value);
            const isBelowUsage =
              !isInvalid && Number.isFinite(next) && next < usedPublished;
            return (
              <Field data-invalid={isInvalid} className="sm:col-span-2">
                <FieldLabel htmlFor={`quota-published-${user.id}`}>
                  Max published notes
                </FieldLabel>
                <Input
                  id={`quota-published-${user.id}`}
                  name={field.name}
                  inputMode="numeric"
                  autoComplete="off"
                  spellCheck={false}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                  aria-invalid={isInvalid}
                  aria-describedby={`quota-published-${user.id}-hint`}
                  disabled={isPending}
                  required
                  className={cn(
                    inputClass,
                    "tabular-nums sm:max-w-[calc(50%-0.5rem)]",
                  )}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
                <FieldDescription
                  id={`quota-published-${user.id}-hint`}
                  className={cn(
                    "text-xs/normal",
                    isBelowUsage && !isInvalid && "text-amber-500",
                  )}
                >
                  {isBelowUsage
                    ? "Below current usage: no new notes can be published until some are unpublished."
                    : "0 to 1,000. Set 0 to stop new publishing; existing links keep working."}
                </FieldDescription>
              </Field>
            );
          }}
        />
      </FieldGroup>
      <DialogFooter>
        <CloseButton />
        <Button
          type="submit"
          disabled={isPending}
          className={submitButtonClass}
        >
          <Save className="size-4" aria-hidden="true" />
          {isPending ? "Saving…" : "Save Quota"}
        </Button>
      </DialogFooter>
    </form>
  );
}

function QuotaContent({
  user,
  canPublish,
  onSaved,
}: {
  user: User;
  canPublish: boolean;
  onSaved: () => void;
}) {
  const quota = useDataQuery<TargetUserRequest, NoteQuota>(
    "tools",
    QUOTA_KEY,
    "/admin/folio/quota",
    false,
    { isQuery: true, variables: { target_user_id: user.id }, staleTime: 0 },
  );

  if (quota.data) {
    return (
      <QuotaForm
        user={user}
        quota={quota.data}
        canPublish={canPublish}
        onSaved={onSaved}
      />
    );
  }

  return (
    <div className="grid gap-6">
      <QuotaHeader email={user.email} />
      {quota.isError ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-md border border-red-500/30 bg-red-500/5 p-3"
        >
          <p className="text-sm text-red-400">
            Unable to load the note quota. {quotaErrorMessage(quota.error)}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void quota.refetch()}
            disabled={quota.isFetching}
            className="rounded-md border-lime-500/20 bg-lime-500/5 text-lime-500 hover:border-lime-500/50 hover:bg-lime-500/10 hover:text-lime-400"
          >
            <RotateCw data-icon="inline-start" aria-hidden="true" />
            {quota.isFetching ? "Retrying…" : "Retry"}
          </Button>
        </div>
      ) : (
        <div
          aria-busy="true"
          aria-label="Loading note quota"
          className="flex flex-col gap-3"
        >
          <Skeleton className="h-8 w-full rounded-md bg-white/10" />
          <Skeleton className="h-8 w-full rounded-md bg-white/10" />
          <Skeleton className="h-16 w-full rounded-md bg-white/10" />
        </div>
      )}
      <DialogFooter>
        <CloseButton />
      </DialogFooter>
    </div>
  );
}

type FolioQuotaDialogProps = {
  user: User;
  canPublish: boolean;
  disabled: boolean;
  disabledReason?: string;
};

export function FolioQuotaDialog({
  user,
  canPublish,
  disabled,
  disabledReason,
}: FolioQuotaDialogProps) {
  const [open, setOpen] = useState(false);
  const label = `Edit note quota for ${user.email}`;

  if (disabledReason) {
    return (
      <LockedButton
        icon={<Gauge aria-hidden="true" />}
        label="Note Quota"
        ariaLabel={label}
        reason={disabledReason}
        className={accentActionClass}
      />
    );
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <IconTooltip label="Note Quota">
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
          <Gauge aria-hidden="true" />
        </DialogTrigger>
      </IconTooltip>
      <DialogContent className={formDialogClass} showCloseButton={false}>
        <QuotaContent
          user={user}
          canPublish={canPublish}
          onSaved={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
