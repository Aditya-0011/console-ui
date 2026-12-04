import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { rankItem } from "@tanstack/match-sorter-utils";
import {
  columnFilteringFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  metaHelper,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  tableFeatures,
  useTable,
  type Column,
  type FilterFn,
  type PaginationState,
  type SortingState,
} from "@tanstack/react-table";
import {
  Ban,
  CircleCheck,
  Globe,
  KeyRound,
  RotateCcw,
  Search,
  Trash2,
} from "lucide-react";

import {
  DATA_SERVICE_LABELS,
  Role,
  UserStatus,
  type DataService,
  type Project,
  type User,
} from "@/lib/objects";
import {
  canPublishFolio,
  canUseFolio,
  grantedPermissions,
} from "@/lib/permissions";
import { formatTimestamp, grpcTimeMillis } from "@/lib/time";
import {
  accentActionClass,
  destructiveActionClass,
  lockedActionClass,
  searchInputClass,
  selectContentClass,
  selectTriggerClass,
} from "@/lib/styles";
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
import { EditProjectsDialog } from "@/components/pages/admin/EditProjectsDialog";
import { FolioQuotaDialog } from "@/components/pages/admin/FolioQuotaDialog";

const ADMIN_LOCKED = "Administrator accounts can't be changed here";
const NO_FOLIO = "This user can't use Folio in Tools";
const ALL = "all";
const PAGE_SIZE = 20;

const ROLE_OPTIONS = [
  { value: ALL, label: "All Roles" },
  { value: String(Role.Admin), label: "Admin" },
  { value: String(Role.Tenant), label: "Tenant" },
];

const STATUS_OPTIONS = [
  { value: ALL, label: "All Statuses" },
  { value: String(UserStatus.Active), label: "Active" },
  { value: String(UserStatus.Disabled), label: "Disabled" },
];

const SORT_OPTIONS: SortOption[] = [
  { id: "email", label: "Email", asc: "A to Z", desc: "Z to A" },
  { id: "created", label: "Created", asc: "Oldest", desc: "Newest" },
  { id: "lastLogin", label: "Last Login", asc: "Oldest", desc: "Newest" },
];

const HEAD_CLASSES: Record<string, string> = {
  email: "pl-4",
  actions: "pr-4 text-right",
};

const COLUMN_CLASSES: Record<string, string> = {
  email: "pl-4 xl:min-w-56 xl:whitespace-normal xl:wrap-anywhere",
  projects:
    "max-w-56 text-xs whitespace-normal [&_[data-slot=badge]]:h-auto [&_[data-slot=badge]]:whitespace-normal",
  created: "text-muted-foreground text-xs",
  lastLogin: "text-muted-foreground text-xs",
  actions: "pr-4",
};

type UsersTableMeta = {
  currentUserId?: number;
  projects: Project[];
  projectsById: Map<number, Project>;
  isBusy: boolean;
  incomplete: Map<number, DataService[]>;
  onResetPassword: (user: User) => void;
  onToggleStatus: (user: User) => void;
  onDelete: (user: User) => void;
};

const features = tableFeatures({
  tableMeta: metaHelper<UsersTableMeta>(),
  columnFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

type UserColumn = Column<typeof features, User, unknown>;

const fuzzyFilter: FilterFn<typeof features, User> = (
  row,
  columnId,
  value,
  addMeta,
) => {
  const itemRank = rankItem(row.getValue(columnId), value);
  addMeta?.({ itemRank });
  return itemRank.passed;
};

const equalsFilter: FilterFn<typeof features, User> = (row, columnId, value) =>
  row.getValue(columnId) === value;

const getRowId = (user: User) => String(user.id);

const helper = createColumnHelper<typeof features, User>();

const columns = helper.columns([
  helper.accessor("email", {
    header: "Email",
    filterFn: fuzzyFilter,
    sortFn: "alphanumeric",
    cell: ({ row, table }) => {
      const user = row.original;
      const failed = table.options.meta!.incomplete.get(user.id);
      return (
        <div className="flex flex-wrap items-center justify-end gap-2 xl:justify-start">
          <span translate="no">{user.email}</span>
          {user.id === table.options.meta!.currentUserId && (
            <StatusPill tone="neutral">You</StatusPill>
          )}
          {user.must_change_password && (
            <StatusPill tone="warning">Pending first login</StatusPill>
          )}
          {failed && (
            <>
              <StatusPill tone="danger">Deletion incomplete</StatusPill>
              <span className="w-full text-xs text-red-400 xl:w-auto">
                Data left in{" "}
                {failed.map((name) => DATA_SERVICE_LABELS[name]).join(", ")}
              </span>
            </>
          )}
        </div>
      );
    },
  }),
  helper.accessor("role", {
    header: "Role",
    filterFn: equalsFilter,
    enableSorting: false,
    cell: ({ row }) => {
      const isAdminRow = row.original.role === Role.Admin;
      return (
        <StatusPill tone={isAdminRow ? "accent" : "neutral"}>
          {isAdminRow ? "Admin" : "Tenant"}
        </StatusPill>
      );
    },
  }),
  helper.accessor("status", {
    header: "Status",
    filterFn: equalsFilter,
    enableSorting: false,
    cell: ({ row }) => {
      const isDisabled = row.original.status === UserStatus.Disabled;
      return (
        <StatusPill tone={isDisabled ? "danger" : "success"}>
          {isDisabled ? "Disabled" : "Active"}
        </StatusPill>
      );
    },
  }),
  helper.display({
    id: "projects",
    header: "Projects",
    cell: ({ row, table }) => {
      const user = row.original;
      if (user.role === Role.Admin) {
        return <span className="text-muted-foreground">All</span>;
      }
      if (user.project_ids.length === 0) {
        return <span className="text-muted-foreground">None</span>;
      }
      const projectsById = table.options.meta!.projectsById;
      const tools = grantedPermissions(user, projectsById);
      return (
        <div className="flex flex-col items-end gap-1.5 xl:items-start">
          <span>
            {user.project_ids
              .map((id) => projectsById.get(id)?.name ?? `#${id}`)
              .join(", ")}
          </span>
          {tools.length > 0 && (
            <div className="flex flex-wrap justify-end gap-1 xl:justify-start">
              {tools.map(({ project, permissions }) => (
                <StatusPill
                  key={project.id}
                  tone={permissions.length > 0 ? "neutral" : "warning"}
                >
                  {project.name}:{" "}
                  {permissions.length > 0
                    ? permissions
                        .map((permission) => permission.name)
                        .join(", ")
                    : "No tools"}
                </StatusPill>
              ))}
            </div>
          )}
        </div>
      );
    },
  }),
  helper.accessor((user) => grpcTimeMillis(user.created_at), {
    id: "created",
    header: "Created",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => formatTimestamp(row.original.created_at),
  }),
  helper.accessor((user) => grpcTimeMillis(user.last_login_at), {
    id: "lastLogin",
    header: "Last Login",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) =>
      row.original.last_login_at
        ? formatTimestamp(row.original.last_login_at)
        : "Never",
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const user = row.original;
      const meta = table.options.meta!;
      const isAdminRow = user.role === Role.Admin;
      const isSelf = user.id === meta.currentUserId;
      const isDisabled = user.status === UserStatus.Disabled;
      const canPublish = canPublishFolio(user, meta.projects);
      return (
        <div className="flex items-center justify-end gap-1">
          <EditProjectsDialog
            user={user}
            projects={meta.projects}
            disabled={meta.isBusy}
            disabledReason={isAdminRow ? ADMIN_LOCKED : undefined}
          />
          <FolioQuotaDialog
            user={user}
            canPublish={canPublish}
            disabled={meta.isBusy}
            disabledReason={
              canUseFolio(user, meta.projects) ? undefined : NO_FOLIO
            }
          />
          {canPublish && (
            <IconTooltip label="Published Notes">
              <Button
                variant="ghost"
                size="icon-sm"
                aria-label={`Published notes of ${user.email}`}
                className={accentActionClass}
                nativeButton={false}
                render={
                  <Link to="/admin/published" search={{ user: user.id }} />
                }
              >
                <Globe aria-hidden="true" />
              </Button>
            </IconTooltip>
          )}
          <ConfirmButton
            label="Reset Password"
            icon={<KeyRound aria-hidden="true" />}
            ariaLabel={`Reset password for ${user.email}`}
            title="Reset password?"
            description={`${user.email} is signed out everywhere and gets a new temporary password that you share with them.`}
            confirmLabel="Reset Password"
            disabled={meta.isBusy}
            disabledReason={
              isSelf ? "Use the Security page for your own password" : undefined
            }
            onConfirm={() => meta.onResetPassword(user)}
          />
          <ConfirmButton
            label={isDisabled ? "Enable" : "Disable"}
            icon={
              isDisabled ? (
                <CircleCheck aria-hidden="true" />
              ) : (
                <Ban aria-hidden="true" />
              )
            }
            ariaLabel={`${isDisabled ? "Enable" : "Disable"} ${user.email}`}
            title={isDisabled ? "Enable account?" : "Disable account?"}
            description={
              isDisabled
                ? `${user.email} will be able to log in again.`
                : `${user.email} is signed out everywhere and can't log in until re-enabled.`
            }
            confirmLabel={isDisabled ? "Enable" : "Disable"}
            destructive={!isDisabled}
            disabled={meta.isBusy}
            disabledReason={isAdminRow ? ADMIN_LOCKED : undefined}
            onConfirm={() => meta.onToggleStatus(user)}
          />
          {meta.incomplete.has(user.id) ? (
            <IconTooltip label="Retry Delete">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                disabled={meta.isBusy}
                focusableWhenDisabled
                aria-label={`Retry deleting ${user.email}`}
                className={cn(destructiveActionClass, lockedActionClass)}
                onClick={() => meta.onDelete(user)}
              >
                <RotateCcw aria-hidden="true" />
              </Button>
            </IconTooltip>
          ) : (
            <ConfirmButton
              label="Delete"
              icon={<Trash2 aria-hidden="true" />}
              ariaLabel={`Delete ${user.email}`}
              title="Delete user?"
              description={`${user.email} loses access immediately, and their data is deleted in every app: Manager portfolio, Wallet and Tools. This can't be undone.`}
              confirmLabel="Delete User"
              destructive
              disabled={meta.isBusy}
              disabledReason={isAdminRow ? ADMIN_LOCKED : undefined}
              onConfirm={() => meta.onDelete(user)}
            />
          )}
        </div>
      );
    },
  }),
]);

function FilterSelect({
  label,
  options,
  column,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  column?: UserColumn;
  onChange: () => void;
}) {
  const filter = column?.getFilterValue() as number | undefined;

  return (
    <Select
      items={options}
      value={filter === undefined ? ALL : String(filter)}
      onValueChange={(value) => {
        if (value === null) return;
        column?.setFilterValue(value === ALL ? undefined : Number(value));
        onChange();
      }}
    >
      <SelectTrigger
        aria-label={label}
        className={cn(selectTriggerClass, "sm:w-36")}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={selectContentClass}>
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              className="rounded-md"
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

type UsersTableProps = UsersTableMeta & { users: User[] };

export function UsersTable({ users, ...meta }: UsersTableProps) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const table = useTable({
    features,
    data: users,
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

  const firstPage = () => setPagination({ pageIndex: 0, pageSize: PAGE_SIZE });
  const emailColumn = table.getColumn("email");
  const matching = table.getPrePaginatedRowModel().rows.length;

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
            aria-label="Filter users by email"
            placeholder="Filter by email…"
            autoComplete="off"
            spellCheck={false}
            value={(emailColumn?.getFilterValue() as string | undefined) ?? ""}
            onChange={(e) => {
              emailColumn?.setFilterValue(e.target.value || undefined);
              firstPage();
            }}
            className={searchInputClass}
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
          <FilterSelect
            label="Filter users by role"
            options={ROLE_OPTIONS}
            column={table.getColumn("role")}
            onChange={firstPage}
          />
          <FilterSelect
            label="Filter users by status"
            options={STATUS_OPTIONS}
            column={table.getColumn("status")}
            onChange={firstPage}
          />
          <SortSelect
            options={SORT_OPTIONS}
            sorting={sorting}
            onSortingChange={setSorting}
            className="col-span-2 sm:w-52 xl:hidden"
          />
        </div>
        <p
          aria-live="polite"
          className="text-muted-foreground text-xs sm:ml-auto"
        >
          {matching} of {users.length} users
        </p>
      </div>

      <DataTable
        table={table}
        label="Users"
        headClasses={HEAD_CLASSES}
        columnClasses={COLUMN_CLASSES}
        empty={
          users.length === 0 ? "No users yet." : "No users match these filters."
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
