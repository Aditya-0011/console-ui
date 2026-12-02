import { useState } from "react";
import { toast } from "sonner";

import { Check, KeyRound } from "lucide-react";

import { useDataMutation, useDataQuery } from "@/api/handler";
import {
  type PasswordConfirmRequest,
  type RecoveryCodesResponse,
  type RecoveryCodesStatus,
  type SimpleResponse,
} from "@/lib/objects";
import { formatTimestamp } from "@/lib/time";
import { secretDialogClass, submitButtonClass } from "@/lib/styles";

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
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill } from "@/components/StatusPill";
import { PasswordConfirmDialog } from "@/components/PasswordConfirmDialog";
import { BackupCodesList } from "@/components/pages/security/BackupCodesList";

const STATUS_KEY = ["recovery-codes"];
const TOTAL_CODES = 10;

export function BackupCodes() {
  // Fresh codes live only in component state, dropped when the dialog closes.
  const [codes, setCodes] = useState<string[] | null>(null);

  const {
    data: status,
    isLoading,
    refetch,
  } = useDataQuery<null, RecoveryCodesStatus>(
    "auth",
    STATUS_KEY,
    "/recovery-codes",
    false,
  );

  const generate = useDataMutation<
    PasswordConfirmRequest,
    RecoveryCodesResponse
  >("auth", "/recovery-codes", false, {
    invalidateKey: [STATUS_KEY],
    onSuccess: (data) => setCodes(data.codes),
  });

  const destroy = useDataMutation<PasswordConfirmRequest, SimpleResponse>(
    "auth",
    "/recovery-codes/delete",
    false,
    {
      invalidateKey: [STATUS_KEY],
      onSuccess: (data) =>
        toast.success(data.message || "Backup codes deleted"),
    },
  );

  const run =
    (mutation: typeof generate | typeof destroy) =>
    async (password: string) => {
      try {
        await mutation.mutateAsync({ password });
        return true;
      } catch {
        return false; // Reported by the global mutation error handler.
      }
    };

  const remaining = status?.remaining ?? 0;
  const isReady = status !== undefined;

  return (
    <Card className="bg-muted/5 ring ring-white/10">
      <CardHeader>
        <CardTitle className="text-lg leading-tight font-semibold tracking-tight">
          <h2>Backup codes</h2>
        </CardTitle>
        <CardDescription>
          Each code resets your password once if you forget it. Generating a new
          set immediately invalidates the old one.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div aria-live="polite" className="text-sm">
          {isLoading ? (
            <Skeleton className="h-5 w-56" />
          ) : !status ? (
            <div className="flex items-center justify-between gap-2 text-red-400">
              Could not load backup code status.
              <Button
                variant="outline"
                size="sm"
                className="rounded-md"
                onClick={() => void refetch()}
              >
                Retry
              </Button>
            </div>
          ) : remaining > 0 ? (
            <p className="flex flex-wrap items-center gap-2">
              <StatusPill tone={remaining <= 3 ? "danger" : "neutral"}>
                {remaining} of {TOTAL_CODES} remaining
              </StatusPill>
              {status?.generated_at && (
                <span className="text-muted-foreground text-xs">
                  Generated {formatTimestamp(status.generated_at)}
                </span>
              )}
            </p>
          ) : (
            <p className="text-red-400">
              You have no backup codes. Generate a set so you can reset your
              password without the administrator.
            </p>
          )}
        </div>

        {isReady && (
          <div className="flex flex-wrap justify-end gap-2">
            {remaining > 0 && (
              <PasswordConfirmDialog
                id="destroy-codes"
                triggerLabel="Destroy All Codes"
                title="Destroy all backup codes?"
                description="Without backup codes the only way to recover a forgotten password is asking the administrator for a temporary one."
                confirmLabel="Destroy Codes"
                pendingLabel="Destroying…"
                destructive
                isPending={destroy.isPending}
                onConfirm={run(destroy)}
              />
            )}
            <PasswordConfirmDialog
              id="generate-codes"
              triggerLabel={
                remaining > 0 ? "Generate New Codes" : "Generate Codes"
              }
              title="Generate new backup codes"
              description={
                remaining > 0
                  ? "Your current codes stop working as soon as the new set is created."
                  : "You will see 10 single-use codes once. Store them somewhere safe."
              }
              confirmLabel="Generate"
              confirmIcon={<KeyRound className="size-4" aria-hidden="true" />}
              pendingLabel="Generating…"
              isPending={generate.isPending}
              onConfirm={run(generate)}
            />
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={codes !== null}
        onOpenChange={(open) => {
          if (!open) {
            setCodes(null);
            generate.reset();
          }
        }}
      >
        <AlertDialogContent className={secretDialogClass}>
          <AlertDialogHeader>
            <AlertDialogTitle>Save your backup codes</AlertDialogTitle>
            <AlertDialogDescription>
              These codes are shown only once and cannot be retrieved later.
              Your previous codes no longer work.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {codes && <BackupCodesList codes={codes} />}
          <AlertDialogFooter>
            <AlertDialogAction
              className={submitButtonClass}
              onClick={() => {
                setCodes(null);
                generate.reset();
              }}
            >
              <Check className="size-4" aria-hidden="true" />I Saved Them
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
