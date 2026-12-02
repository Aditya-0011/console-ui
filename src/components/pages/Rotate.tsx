import { useState } from "react";

import { RefreshCw } from "lucide-react";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

import { Button } from "@/components/ui/button";
import { ConfirmDialogFooter } from "@/components/ConfirmButton";
import { IconTooltip } from "@/components/IconTooltip";
import {
  destructiveActionClass,
  destructiveDialogClass,
  lockedActionClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

type RotateProps = {
  description: string;
  name: string;
  title: string;
  isRotating: boolean;
  onRotate: () => void;
};

export function Rotate({
  description,
  name,
  title,
  isRotating,
  onRotate,
}: RotateProps) {
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <IconTooltip label={title}>
        <AlertDialogTrigger
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={title}
              disabled={isRotating}
              focusableWhenDisabled
              className={cn(destructiveActionClass, lockedActionClass)}
            />
          }
        >
          <RefreshCw
            aria-hidden="true"
            className={
              isRotating ? "animate-spin motion-reduce:animate-none" : ""
            }
          />
        </AlertDialogTrigger>
      </IconTooltip>
      <AlertDialogContent className={destructiveDialogClass}>
        <AlertDialogHeader>
          <AlertDialogTitle>
            How <span className="font-medium text-emerald-500/50">high</span>{" "}
            are you?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {description}{" "}
            <span className="font-medium text-red-500">{name}</span>.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ConfirmDialogFooter
          confirmLabel="Rotate"
          confirmIcon={<RefreshCw className="size-4" aria-hidden="true" />}
          destructive
          disabled={isRotating}
          onConfirm={() => {
            onRotate();
            setOpen(false);
          }}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
