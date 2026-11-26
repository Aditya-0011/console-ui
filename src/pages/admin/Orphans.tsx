import { toast } from "sonner";

import { AlertTriangle, Trash2 } from "lucide-react";

import { useDataMutation, useDataQuery } from "@/api/handler";
import {
  DATA_SERVICE_LABELS,
  type DataService,
  type OrphanService,
  type OrphansResponse,
  type PurgeOrphanRequest,
  type SimpleResponse,
} from "@/lib/objects";
import { tableCellClass, tableHeadClass, tableRowClass } from "@/lib/styles";
import { cn } from "@/lib/utils";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmButton } from "@/components/ConfirmButton";
import { Error } from "@/components/Error";
import { Loading } from "@/components/Loading";

const ORPHANS_KEY = ["admin", "orphans"];
const EMPTY_SERVICES: OrphanService[] = [];

type OrphanRow = { service: DataService; userId: number };

export default function Orphans() {
  const { data, isLoading, isError, refetch } = useDataQuery<
    null,
    OrphansResponse
  >("auth", ORPHANS_KEY, "/admin/orphans", false);

  const purge = useDataMutation<PurgeOrphanRequest, SimpleResponse>(
    "auth",
    "/admin/orphans/purge",
    false,
    {
      invalidateKey: [ORPHANS_KEY],
      onSuccess: (response) => toast.success(response.message),
    },
  );

  if (isLoading) return <Loading content="orphaned data" />;
  if (isError) {
    return <Error content="orphaned data" onRetry={() => void refetch()} />;
  }

  const services = data?.services ?? EMPTY_SERVICES;
  const failed = services.filter((s) => s.error);
  const rows: OrphanRow[] = services.flatMap((s) =>
    (s.user_ids ?? []).map((userId) => ({ service: s.service, userId })),
  );

  return (
    <div className="mx-auto flex w-full flex-col gap-6 text-white">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">Orphaned data</h1>
        <p className="text-muted-foreground mt-1 text-xs">
          Data an app still holds for user ids that no longer exist
        </p>
      </div>

      {failed.length > 0 && (
        <ul role="alert" className="flex flex-col gap-1.5">
          {failed.map((s) => (
            <li
              key={s.service}
              className="flex items-start gap-2 text-sm text-red-400"
            >
              <AlertTriangle
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-red-500"
              />
              <span>
                Couldn&apos;t check{" "}
                {DATA_SERVICE_LABELS[s.service] ?? s.service} for orphaned data.
                Try again later.
              </span>
            </li>
          ))}
        </ul>
      )}

      <div className="overflow-x-auto rounded-xl border border-white/10 bg-neutral-950/20">
        <Table className="table-stack">
          <TableHeader>
            <TableRow className="border-white/10 hover:bg-transparent">
              <TableHead className={cn(tableHeadClass, "pl-4")}>App</TableHead>
              <TableHead className={tableHeadClass}>User id</TableHead>
              <TableHead className={cn(tableHeadClass, "pr-4 text-right")}>
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center">
                  No orphaned data.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => {
                const label = DATA_SERVICE_LABELS[row.service] ?? row.service;
                return (
                  <TableRow
                    key={`${row.service}-${row.userId}`}
                    className={tableRowClass}
                  >
                    <TableCell
                      className={cn(tableCellClass, "pl-4")}
                      data-label="App"
                    >
                      {label}
                    </TableCell>
                    <TableCell className={tableCellClass} data-label="User id">
                      <span className="font-mono text-xs tabular-nums">
                        {row.userId}
                      </span>
                    </TableCell>
                    <TableCell className={cn(tableCellClass, "pr-4")}>
                      <div className="flex items-center justify-end">
                        <ConfirmButton
                          label="Purge"
                          icon={<Trash2 aria-hidden="true" />}
                          ariaLabel={`Purge ${label} data of user ${row.userId}`}
                          title="Purge orphaned data?"
                          description={`Everything ${label} holds for user id ${row.userId} is deleted. This can't be undone.`}
                          confirmLabel="Purge"
                          destructive
                          disabled={purge.isPending}
                          onConfirm={() =>
                            purge.mutate({
                              service: row.service,
                              target_user_id: row.userId,
                            })
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
