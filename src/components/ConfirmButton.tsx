import { useId, useState } from "react";

import { Check, Trash2, X } from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { IconTooltip } from "@/components/IconTooltip";
import {
  accentActionClass,
  cancelButtonClass,
  destructiveActionClass,
  destructiveButtonClass,
  destructiveDialogClass,
  dialogClass,
  lockedActionClass,
  submitButtonClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

type ConfirmButtonProps = {
  label: React.ReactNode;
  icon?: React.ReactNode;
  confirmIcon?: React.ReactNode;
  ariaLabel?: string;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  destructive?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  onConfirm: () => void;
};

type LockedButtonProps = {
  icon?: React.ReactNode;
  label: React.ReactNode;
  ariaLabel?: string;
  reason: string;
  className: string;
};

export function LockedButton({
  icon,
  label,
  ariaLabel,
  reason,
  className,
}: LockedButtonProps) {
  const reasonId = useId();

  return (
    <>
      <IconTooltip label={reason}>
        <Button
          type="button"
          variant="ghost"
          size={icon ? "icon-sm" : "sm"}
          disabled
          focusableWhenDisabled
          aria-label={ariaLabel}
          aria-describedby={reasonId}
          className={cn(className, lockedActionClass)}
        >
          {icon ?? label}
        </Button>
      </IconTooltip>
      <span id={reasonId} className="sr-only">
        {reason}
      </span>
    </>
  );
}

export function ConfirmDialogFooter({
  confirmLabel,
  confirmIcon,
  destructive = false,
  disabled,
  onConfirm,
}: {
  confirmLabel: React.ReactNode;
  confirmIcon: React.ReactNode;
  destructive?: boolean;
  disabled?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialogFooter>
      <AlertDialogCancel className={cancelButtonClass}>
        <X className="size-4" aria-hidden="true" />
        Cancel
      </AlertDialogCancel>
      <AlertDialogAction
        disabled={disabled}
        onClick={onConfirm}
        className={
          destructive
            ? cn("flex items-center gap-1.5", destructiveButtonClass)
            : submitButtonClass
        }
      >
        {confirmIcon}
        {confirmLabel}
      </AlertDialogAction>
    </AlertDialogFooter>
  );
}

/** A small action button guarded by a confirmation dialog. */
export function ConfirmButton({
  label,
  icon,
  confirmIcon,
  ariaLabel,
  title,
  description,
  confirmLabel,
  destructive = false,
  disabled = false,
  disabledReason,
  onConfirm,
}: ConfirmButtonProps) {
  const [open, setOpen] = useState(false);
  const triggerClass = destructive
    ? icon
      ? destructiveActionClass
      : destructiveButtonClass
    : accentActionClass;
  const hint = typeof label === "string" ? label : ariaLabel;

  if (disabledReason) {
    return (
      <LockedButton
        icon={icon}
        label={label}
        ariaLabel={ariaLabel}
        reason={disabledReason}
        className={triggerClass}
      />
    );
  }

  const trigger = (
    <AlertDialogTrigger
      render={
        <Button
          type="button"
          variant={destructive && !icon ? "outline" : "ghost"}
          size={icon ? "icon-sm" : destructive ? "default" : "sm"}
          disabled={disabled}
          focusableWhenDisabled={Boolean(icon)}
          aria-label={ariaLabel}
          className={cn(triggerClass, icon && lockedActionClass)}
        />
      }
    >
      {icon ?? label}
    </AlertDialogTrigger>
  );

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {icon && hint ? (
        <IconTooltip label={hint}>{trigger}</IconTooltip>
      ) : (
        trigger
      )}
      <AlertDialogContent
        className={destructive ? destructiveDialogClass : dialogClass}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription className="wrap-anywhere">
            {description}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ConfirmDialogFooter
          confirmLabel={confirmLabel}
          confirmIcon={
            confirmIcon ??
            icon ??
            (destructive ? (
              <Trash2 className="size-4" aria-hidden="true" />
            ) : (
              <Check className="size-4" aria-hidden="true" />
            ))
          }
          destructive={destructive}
          onConfirm={() => {
            onConfirm();
            setOpen(false);
          }}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
