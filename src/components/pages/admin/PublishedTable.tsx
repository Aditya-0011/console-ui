import { useState } from "react";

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
import { ExternalLink, GlobeLock, Search } from "lucide-react";

import { type AllPublishedNote } from "@/lib/objects";
import {
  accentActionClass,
  searchInputClass,
  selectContentClass,
  selectTriggerClass,
} from "@/lib/styles";
import { formatTimestamp, grpcTimeMillis } from "@/lib/time";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ConfirmButton } from "@/components/ConfirmButton";
import { IconTooltip } from "@/components/IconTooltip";
import {
  DataTable,
  DataTablePagination,
  SortSelect,
  type SortOption,
} from "@/components/DataTable";
import { StatusPill } from "@/components/StatusPill";

const PAGE_SIZE = 20;
const ALL = "all";
const DATE = { day: "numeric", month: "short", year: "numeric" } as const;
const DEFAULT_SORTING: SortingState = [{ id: "published", desc: true }];

export type PublishedRow = AllPublishedNote & {
  email: string | null;
  owner: string;
  displayTitle: string;
  displayFolder: string;
};

type PublishedTableMeta = {
  enabled: boolean;
  isUnpublishing: boolean;
  onUnpublish: (row: PublishedRow) => void;
};

function safeUrl(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

const features = tableFeatures({
  tableMeta: metaHelper<PublishedTableMeta>(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, PublishedRow>();

const SORT_OPTIONS: SortOption[] = [
  { id: "published", label: "Published", asc: "Oldest", desc: "Newest" },
  { id: "title", label: "Title", asc: "A to Z", desc: "Z to A" },
  { id: "owner", label: "User", asc: "A to Z", desc: "Z to A" },
  { id: "folder", label: "Folder", asc: "A to Z", desc: "Z to A" },
];

const HEAD_CLASSES: Record<string, string> = {
  owner: "pl-4",
  actions: "pr-4 text-right",
};

const COLUMN_CLASSES: Record<string, string> = {
  owner: "pl-4 xl:max-w-56",
  title: "xl:max-w-72",
  folder: "text-muted-foreground text-xs xl:max-w-48",
  published: "text-muted-foreground text-xs tabular-nums",
  actions: "pr-4",
};

const getRowId = (row: PublishedRow) => `${row.user_id}-${row.id}`;

const columns = helper.columns([
  helper.accessor("owner", {
    header: "User",
    sortFn: "alphanumeric",
    cell: ({ row }) => (
      <span
        className={cn(
          "block wrap-anywhere whitespace-normal xl:truncate",
          !row.original.email && "text-muted-foreground",
        )}
        title={row.original.owner}
        translate="no"
      >
        {row.original.owner}
      </span>
    ),
  }),
  helper.accessor("displayTitle", {
    id: "title",
    header: "Title",
    sortFn: "alphanumeric",
    cell: ({ row }) => (
      <span
        className="block font-medium wrap-anywhere whitespace-normal xl:truncate"
        title={row.original.displayTitle}
      >
        {row.original.displayTitle}
      </span>
    ),
  }),
  helper.accessor("displayFolder", {
    id: "folder",
    header: "Folder",
    sortFn: "alphanumeric",
    cell: ({ row }) => (
      <span
        className="block wrap-anywhere whitespace-normal xl:truncate"
        title={row.original.displayFolder}
      >
        {row.original.displayFolder}
      </span>
    ),
  }),
  helper.accessor((row) => grpcTimeMillis(row.published_at), {
    id: "published",
    header: "Published",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) =>
      row.original.published_at
        ? formatTimestamp(row.original.published_at, DATE)
        : "—",
  }),
  helper.display({
    id: "status",
    header: "Status",
    cell: ({ row }) =>
      row.original.outdated ? (
        <StatusPill tone="warning">Outdated</StatusPill>
      ) : (
        <StatusPill tone="success">Current</StatusPill>
      ),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const note = row.original;
      const meta = table.options.meta!;
      const url = safeUrl(note.url);
      return (
        <div className="flex items-center justify-end gap-1">
          {url && (
            <IconTooltip label="Open Published Page">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Open published page of ${note.displayTitle}`}
                className={accentActionClass}
                nativeButton={false}
                render={
                  <a href={url} target="_blank" rel="noopener noreferrer" />
                }
              >
                <ExternalLink aria-hidden="true" />
              </Button>
            </IconTooltip>
          )}
          <ConfirmButton
            label="Unpublish"
            icon={<GlobeLock aria-hidden="true" />}
            ariaLabel={`Unpublish ${note.displayTitle}`}
            title="Unpublish note?"
            description={
              <>
                The public page for{" "}
                <span className="wrap-anywhere text-white">
                  {note.displayTitle}
                </span>{" "}
                by{" "}
                <span className="wrap-anywhere text-white" translate="no">
                  {note.owner}
                </span>{" "}
                stops working right away. They can publish it again later.
              </>
            }
            confirmLabel="Unpublish"
            destructive
            disabled={meta.isUnpublishing}
            disabledReason={
              meta.enabled
                ? undefined
                : "Publishing isn't configured on the server"
            }
            onConfirm={() => meta.onUnpublish(note)}
          />
        </div>
      );
    },
  }),
]);

type UserOption = { value: string; label: string };

type PublishedTableProps = PublishedTableMeta & {
  rows: PublishedRow[];
  userOptions: UserOption[];
  userId: number | null;
  onUserChange: (userId: number | null) => void;
};

export function PublishedTable({
  rows,
  userOptions,
  userId,
  onUserChange,
  ...meta
}: PublishedTableProps) {
  const [query, setQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>(DEFAULT_SORTING);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const needle = query.trim().toLowerCase();
  const visible = rows.filter(
    (row) =>
      (userId === null || row.user_id === userId) &&
      (!needle ||
        row.displayTitle.toLowerCase().includes(needle) ||
        row.displayFolder.toLowerCase().includes(needle) ||
        row.owner.toLowerCase().includes(needle)),
  );

  const table = useTable({
    features,
    data: visible,
    columns,
    meta,
    getRowId,
    autoResetPageIndex: false,
    enableSortingRemoval: false,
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

  const firstPage = () => setPagination({ pageIndex: 0, pageSize: PAGE_SIZE });
  const items = [{ value: ALL, label: "All Users" }, ...userOptions];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="relative w-full sm:max-w-sm">
          <Search
            aria-hidden="true"
            className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          />
          <Input
            type="search"
            aria-label="Search published notes by title, folder or email"
            placeholder="Search title, folder or email…"
            autoComplete="off"
            spellCheck={false}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              firstPage();
            }}
            className={searchInputClass}
          />
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <Select
            items={items}
            value={userId === null ? ALL : String(userId)}
            onValueChange={(value) => {
              if (value === null) return;
              onUserChange(value === ALL ? null : Number(value));
              firstPage();
            }}
          >
            <SelectTrigger
              aria-label="Filter published notes by user"
              className={cn(selectTriggerClass, "min-w-0 sm:w-64")}
            >
              <SelectValue className="min-w-0 truncate" />
            </SelectTrigger>
            <SelectContent className={cn(selectContentClass, "max-w-[90vw]")}>
              <SelectGroup>
                {items.map((item) => (
                  <SelectItem
                    key={item.value}
                    value={item.value}
                    className="rounded-md wrap-anywhere"
                  >
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
          <SortSelect
            options={SORT_OPTIONS}
            sorting={sorting}
            onSortingChange={setSorting}
            originalLabel=""
            className="xl:hidden"
          />
        </div>
        <p
          aria-live="polite"
          className="text-muted-foreground text-xs sm:ml-auto"
        >
          {visible.length} of {rows.length} notes
        </p>
      </div>

      <DataTable
        table={table}
        label="Published notes"
        headClasses={HEAD_CLASSES}
        columnClasses={COLUMN_CLASSES}
        empty={
          rows.length === 0
            ? "No published notes yet."
            : "No published notes match these filters."
        }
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
