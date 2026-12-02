import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_basic,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import { toast } from "sonner";

import { LogOut } from "lucide-react";

import { useDataMutation, useDataQuery } from "@/api/handler";
import { useAuth } from "@/contexts/AuthContext";
import {
  type DeviceSession,
  type SessionsResponse,
  type SimpleResponse,
} from "@/lib/objects";
import { formatTimestamp, grpcTimeMillis } from "@/lib/time";
import { describeUserAgent } from "@/lib/user-agent";
import {
  destructiveActionClass,
  destructiveButtonClass,
  destructiveDialogClass,
  lockedActionClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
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
import { ConfirmDialogFooter } from "@/components/ConfirmButton";
import { IconTooltip } from "@/components/IconTooltip";
import {
  DataTable,
  DataTablePagination,
  SortSelect,
  type SortOption,
} from "@/components/DataTable";
import { StatusPill } from "@/components/StatusPill";

const SESSIONS_KEY = ["sessions"];
const EMPTY_SESSIONS: DeviceSession[] = [];
const PAGE_SIZE = 10;

type SessionsTableMeta = {
  isRevoking: boolean;
  onRevoke: (session: DeviceSession) => void;
};

const features = tableFeatures({
  tableMeta: metaHelper<SessionsTableMeta>(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, DeviceSession>();

const SORT_OPTIONS: SortOption[] = [
  { id: "signedIn", label: "Signed In", asc: "Oldest", desc: "Newest" },
  { id: "lastActive", label: "Last Active", asc: "Oldest", desc: "Newest" },
];

const COLUMN_CLASSES: Record<string, string> = {
  ip: "font-mono text-xs wrap-anywhere whitespace-normal",
  signedIn: "text-muted-foreground text-xs",
  lastActive: "text-muted-foreground text-xs",
  actions: "text-right",
};

const HEAD_CLASSES: Record<string, string> = { actions: "text-right" };

const getRowId = (session: DeviceSession) => session.id;

const columns = helper.columns([
  helper.display({
    id: "device",
    header: "Device",
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center justify-end gap-2 xl:justify-start">
        <span title={row.original.user_agent}>
          {describeUserAgent(row.original.user_agent)}
        </span>
        {row.original.current && (
          <StatusPill tone="neutral">This device</StatusPill>
        )}
      </div>
    ),
  }),
  helper.accessor("ip", {
    header: "IP",
    enableSorting: false,
    cell: ({ row }) => <span translate="no">{row.original.ip || "—"}</span>,
  }),
  helper.accessor((session) => grpcTimeMillis(session.created_at), {
    id: "signedIn",
    header: "Signed In",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => formatTimestamp(row.original.created_at),
  }),
  helper.accessor((session) => grpcTimeMillis(session.last_seen_at), {
    id: "lastActive",
    header: "Last Active",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => formatTimestamp(row.original.last_seen_at),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const meta = table.options.meta!;
      return (
        <RevokeButton
          session={row.original}
          disabled={meta.isRevoking}
          onConfirm={() => meta.onRevoke(row.original)}
        />
      );
    },
  }),
]);

function SessionsTable({
  sessions,
  ...meta
}: SessionsTableMeta & { sessions: DeviceSession[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const table = useTable({
    features,
    data: sessions,
    columns,
    meta,
    getRowId,
    autoResetPageIndex: false,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
  });

  const pageCount = table.getPageCount();
  if (pagination.pageIndex > 0 && pagination.pageIndex >= pageCount) {
    setPagination({
      pageIndex: Math.max(0, pageCount - 1),
      pageSize: PAGE_SIZE,
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {sessions.length > 1 && (
        <SortSelect
          options={SORT_OPTIONS}
          sorting={sorting}
          onSortingChange={setSorting}
          className="xl:hidden"
        />
      )}
      <DataTable
        table={table}
        label="Signed-in devices"
        headClasses={HEAD_CLASSES}
        columnClasses={COLUMN_CLASSES}
        empty="No active sessions."
        className="rounded-none border-0 bg-transparent"
      />
      <DataTablePagination
        pageIndex={pagination.pageIndex}
        pageCount={pageCount}
        canPrevious={table.getCanPreviousPage()}
        canNext={table.getCanNextPage()}
        onPrevious={() => table.previousPage()}
        onNext={() => table.nextPage()}
      />
    </div>
  );
}

export function Sessions() {
  const queryClient = useQueryClient();
  const { logout } = useAuth();

  const { data, isLoading, isError, refetch } = useDataQuery<
    null,
    SessionsResponse
  >("auth", SESSIONS_KEY, "/sessions", false, { staleTime: 30 * 1000 });

  const revoke = useDataMutation<{ session_id: string }, SimpleResponse>(
    "auth",
    "/sessions/revoke",
    false,
    { invalidateKey: [SESSIONS_KEY] },
  );

  const revokeOthers = useDataMutation<null, SimpleResponse>(
    "auth",
    "/sessions/revoke-others",
    false,
    {
      invalidateKey: [SESSIONS_KEY],
      onSuccess: (response) =>
        toast.success(response.message || "Signed out other devices"),
    },
  );

  const sessions = data?.sessions ?? EMPTY_SESSIONS;
  const others = sessions.filter((session) => !session.current).length;

  const revokeSession = (session: DeviceSession) => {
    revoke.mutate(
      { session_id: session.id },
      {
        onSuccess: (response) => {
          if (session.current) {
            queryClient.clear();
            logout();
            return;
          }
          toast.success(response.message || "Session revoked");
        },
      },
    );
  };

  return (
    <Card className="bg-muted/5 ring ring-white/10">
      <CardHeader>
        <CardTitle className="text-lg leading-tight font-semibold tracking-tight">
          <h2>Signed-In Devices</h2>
        </CardTitle>
        <CardDescription>
          Revoke a device you don&apos;t recognise. Revoking this device signs
          you out.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : isError ? (
          <div className="flex items-center justify-between gap-2 text-sm text-red-400">
            Could not load your sessions.
            <Button
              variant="outline"
              size="sm"
              className="rounded-md"
              onClick={() => void refetch()}
            >
              Retry
            </Button>
          </div>
        ) : (
          <SessionsTable
            sessions={sessions}
            isRevoking={revoke.isPending}
            onRevoke={revokeSession}
          />
        )}

        <div className="flex justify-end">
          <Button
            type="button"
            variant="outline"
            disabled={others === 0 || revokeOthers.isPending}
            onClick={() => revokeOthers.mutate(null)}
            className={destructiveButtonClass}
          >
            {revokeOthers.isPending ? "Signing Out…" : "Sign Out Other Devices"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function RevokeButton({
  session,
  disabled,
  onConfirm,
}: {
  session: DeviceSession;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const label = `Revoke ${describeUserAgent(session.user_agent)}${
    session.current ? " (this device)" : ""
  }`;

  const tooltip = session.current ? "Sign Out This Device" : "Revoke Session";
  const buttonProps = {
    type: "button",
    variant: "ghost",
    size: "icon-sm",
    disabled,
    focusableWhenDisabled: true,
    "aria-label": label,
    className: cn(destructiveActionClass, lockedActionClass),
  } as const;

  if (!session.current) {
    return (
      <IconTooltip label={tooltip}>
        <Button {...buttonProps} onClick={onConfirm}>
          <LogOut aria-hidden="true" />
        </Button>
      </IconTooltip>
    );
  }

  return (
    <AlertDialog>
      <IconTooltip label={tooltip}>
        <AlertDialogTrigger render={<Button {...buttonProps} />}>
          <LogOut aria-hidden="true" />
        </AlertDialogTrigger>
      </IconTooltip>
      <AlertDialogContent className={destructiveDialogClass}>
        <AlertDialogHeader>
          <AlertDialogTitle>Sign out this device?</AlertDialogTitle>
          <AlertDialogDescription>
            This is the session you are using right now. You will be signed out
            immediately.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <ConfirmDialogFooter
          confirmLabel="Sign Out"
          confirmIcon={<LogOut className="size-4" aria-hidden="true" />}
          destructive
          onConfirm={onConfirm}
        />
      </AlertDialogContent>
    </AlertDialog>
  );
}
