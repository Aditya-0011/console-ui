import { useState } from "react";
import { toast } from "sonner";

import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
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

import { ConfirmButton } from "@/components/ConfirmButton";
import { DataTable, DataTablePagination } from "@/components/DataTable";
import { Error } from "@/components/Error";
import { Loading } from "@/components/Loading";

const ORPHANS_KEY = ["admin", "orphans"];
const EMPTY_SERVICES: OrphanService[] = [];
const PAGE_SIZE = 20;

type OrphanRow = { service: DataService; label: string; userId: number };

type OrphansTableMeta = {
  isPurging: boolean;
  onPurge: (row: OrphanRow) => void;
};

const features = tableFeatures({
  tableMeta: metaHelper<OrphansTableMeta>(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, OrphanRow>();

const HEAD_CLASSES: Record<string, string> = {
  label: "pl-4",
  actions: "pr-4 text-right",
};

const COLUMN_CLASSES: Record<string, string> = {
  label: "pl-4",
  actions: "pr-4",
};

const getRowId = (row: OrphanRow) => `${row.service}-${row.userId}`;

const columns = helper.columns([
  helper.accessor("label", { header: "App", sortFn: "alphanumeric" }),
  helper.accessor("userId", {
    header: "User ID",
    sortFn: "basic",
    cell: ({ row }) => (
      <span className="font-mono text-xs tabular-nums">
        {row.original.userId}
      </span>
    ),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const { label, userId } = row.original;
      const meta = table.options.meta!;
      return (
        <div className="flex items-center justify-end">
          <ConfirmButton
            label="Purge"
            icon={<Trash2 aria-hidden="true" />}
            ariaLabel={`Purge ${label} data of user ${userId}`}
            title="Purge orphaned data?"
            description={`Everything ${label} holds for user id ${userId} is deleted. This can't be undone.`}
            confirmLabel="Purge"
            destructive
            disabled={meta.isPurging}
            onConfirm={() => meta.onPurge(row.original)}
          />
        </div>
      );
    },
  }),
]);

function OrphansTable({
  rows,
  ...meta
}: OrphansTableMeta & { rows: OrphanRow[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const table = useTable({
    features,
    data: rows,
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
      <DataTable
        table={table}
        label="Orphaned data"
        headClasses={HEAD_CLASSES}
        columnClasses={COLUMN_CLASSES}
        empty="No orphaned data."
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
    (s.user_ids ?? []).map((userId) => ({
      service: s.service,
      label: DATA_SERVICE_LABELS[s.service] ?? s.service,
      userId,
    })),
  );

  return (
    <div className="mx-auto flex w-full flex-col gap-6 text-white">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">Orphaned Data</h1>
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

      <OrphansTable
        rows={rows}
        isPurging={purge.isPending}
        onPurge={(row) =>
          purge.mutate({ service: row.service, target_user_id: row.userId })
        }
      />
    </div>
  );
}
