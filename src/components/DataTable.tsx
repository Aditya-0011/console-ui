import type { ReactNode } from "react";

import type {
  ReactTable,
  RowData,
  SortingState,
  TableFeatures,
} from "@tanstack/react-table";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import {
  selectContentClass,
  selectTriggerClass,
  tableCellClass,
  tableHeadClass,
  tableRowClass,
} from "@/lib/styles";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type SortableColumn = {
  getCanSort?: () => boolean;
  getIsSorted?: () => false | "asc" | "desc";
  getNextSortingOrder?: () => false | "asc" | "desc";
  getToggleSortingHandler?: () => undefined | ((event: unknown) => void);
};

const ARIA_SORT = {
  asc: "ascending",
  desc: "descending",
} as const;

type DataTableProps<TFeatures extends TableFeatures, TData extends RowData> = {
  table: ReactTable<TFeatures, TData, unknown>;
  label: string;
  empty: ReactNode;
  columnClasses?: Record<string, string>;
  headClasses?: Record<string, string>;
  className?: string;
};

function SortLabel({
  label,
  column,
}: {
  label: string;
  column: SortableColumn;
}) {
  "use no memo";
  const sorted = column.getIsSorted?.() ?? false;
  const next = column.getNextSortingOrder?.() ?? false;
  const Icon =
    sorted === "asc" ? ArrowUp : sorted === "desc" ? ArrowDown : ArrowUpDown;
  const hint =
    next === "asc"
      ? "ascending"
      : next === "desc"
        ? "descending"
        : "in the original order";

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={`Sort by ${label} ${hint}`}
      onClick={column.getToggleSortingHandler?.()}
      className={cn(
        "-ml-2.5 h-8 gap-1.5 px-2.5 font-medium transition-colors hover:bg-white/5",
        sorted && "text-lime-500 hover:text-lime-400",
      )}
    >
      {label}
      <Icon
        aria-hidden="true"
        className={cn("size-3.5", !sorted && "text-muted-foreground")}
      />
    </Button>
  );
}

export function DataTable<
  TFeatures extends TableFeatures,
  TData extends RowData,
>({
  table,
  label,
  empty,
  columnClasses = {},
  headClasses = {},
  className,
}: DataTableProps<TFeatures, TData>) {
  "use no memo";
  const rows = table.getRowModel().rows;
  const columnCount = table.getAllLeafColumns().length;

  return (
    <div
      className={cn(
        "overflow-x-auto rounded-xl border border-white/10 bg-neutral-950/20",
        className,
      )}
    >
      <Table className="table-stack" aria-label={label}>
        <TableHeader>
          {table.getHeaderGroups().map((group) => (
            <TableRow
              key={group.id}
              className="border-white/10 hover:bg-transparent"
            >
              {group.headers.map((header) => {
                const column = header.column as unknown as SortableColumn;
                const text = header.column.columnDef.header;
                const canSort =
                  typeof text === "string" && column.getCanSort?.() === true;
                const sorted = canSort ? column.getIsSorted?.() : false;
                return (
                  <TableHead
                    key={header.id}
                    aria-sort={
                      canSort
                        ? sorted
                          ? ARIA_SORT[sorted]
                          : "none"
                        : undefined
                    }
                    className={cn(
                      tableHeadClass,
                      headClasses[header.column.id],
                    )}
                  >
                    {header.isPlaceholder ? null : canSort ? (
                      <SortLabel label={text} column={column} />
                    ) : (
                      <table.FlexRender header={header} />
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length === 0 ? (
            <TableRow className="hover:bg-transparent">
              <TableCell
                colSpan={columnCount}
                className="text-muted-foreground h-24 text-center whitespace-normal"
              >
                {empty}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow key={row.id} className={tableRowClass}>
                {row.getAllCells().map((cell) => {
                  const text = cell.column.columnDef.header;
                  return (
                    <TableCell
                      key={cell.id}
                      data-label={typeof text === "string" ? text : undefined}
                      className={cn(
                        tableCellClass,
                        columnClasses[cell.column.id],
                      )}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

type PaginationProps = {
  pageIndex: number;
  pageCount: number;
  canPrevious: boolean;
  canNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

const pageButtonClass =
  "rounded-md border-white/10 bg-transparent transition-colors hover:bg-white/10";

export function DataTablePagination({
  pageIndex,
  pageCount,
  canPrevious,
  canNext,
  onPrevious,
  onNext,
}: PaginationProps) {
  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex flex-wrap items-center justify-end gap-2"
    >
      <p aria-live="polite" className="text-muted-foreground mr-auto text-xs">
        Page {pageIndex + 1} of {pageCount}
      </p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onPrevious}
        disabled={!canPrevious}
        className={pageButtonClass}
      >
        <ChevronLeft data-icon="inline-start" aria-hidden="true" />
        Previous
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onNext}
        disabled={!canNext}
        className={pageButtonClass}
      >
        Next
        <ChevronRight data-icon="inline-end" aria-hidden="true" />
      </Button>
    </nav>
  );
}

export type SortOption = {
  id: string;
  label: string;
  asc: string;
  desc: string;
};

const ORIGINAL = "original";

export function SortSelect({
  options,
  sorting,
  onSortingChange,
  originalLabel = "Default Order",
  className,
}: {
  options: SortOption[];
  sorting: SortingState;
  onSortingChange: (sorting: SortingState) => void;
  originalLabel?: string;
  className?: string;
}) {
  const items = [
    ...(originalLabel ? [{ value: ORIGINAL, label: originalLabel }] : []),
    ...options.flatMap((option) => [
      { value: `${option.id}:desc`, label: `${option.label}: ${option.desc}` },
      { value: `${option.id}:asc`, label: `${option.label}: ${option.asc}` },
    ]),
  ];
  const current = sorting[0];
  const value = current
    ? `${current.id}:${current.desc ? "desc" : "asc"}`
    : ORIGINAL;

  return (
    <Select
      items={items}
      value={value}
      onValueChange={(next) => {
        if (next === null) return;
        if (next === ORIGINAL) {
          onSortingChange([]);
          return;
        }
        const [id, direction] = next.split(":");
        onSortingChange([{ id, desc: direction === "desc" }]);
      }}
    >
      <SelectTrigger
        aria-label="Sort rows"
        className={cn(selectTriggerClass, "sm:w-52", className)}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={selectContentClass}>
        <SelectGroup>
          {items.map((item) => (
            <SelectItem
              key={item.value}
              value={item.value}
              className="rounded-md"
            >
              {item.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
