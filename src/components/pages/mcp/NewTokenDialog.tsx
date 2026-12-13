import { Check, Copy } from "lucide-react";

import { secretDialogClass, submitButtonClass } from "@/lib/styles";
import { copyText } from "@/lib/utils";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

type NewTokenDialogProps = {
  secret: string | null;
  onClose: () => void;
};

export function NewTokenDialog({ secret, onClose }: NewTokenDialogProps) {
  return (
    <AlertDialog
      open={secret !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <AlertDialogContent className={secretDialogClass}>
        <AlertDialogHeader>
          <AlertDialogTitle>Your new token</AlertDialogTitle>
          <AlertDialogDescription>
            Copy it now. It is stored hashed and cannot be shown again. Anyone
            who has it can use your notes with the permissions you chose.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <code
          translate="no"
          className="block rounded-md bg-neutral-900 p-3 font-mono text-sm break-all text-lime-400"
        >
          {secret}
        </code>
        <AlertDialogFooter>
          <Button
            type="button"
            variant="outline"
            className="rounded-md"
            onClick={() =>
              secret && copyText(secret, "Token copied to clipboard")
            }
          >
            <Copy data-icon="inline-start" aria-hidden="true" />
            Copy Token
          </Button>
          <AlertDialogAction onClick={onClose} className={submitButtonClass}>
            <Check className="size-4" aria-hidden="true" />I Saved It
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
