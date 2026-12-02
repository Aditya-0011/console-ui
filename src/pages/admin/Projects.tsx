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
import { Trash2 } from "lucide-react";

import { useDataMutation, useDataQuery } from "@/api/handler";
import {
  PROJECT_STATUS_LABELS,
  ProjectStatus,
  type Project,
  type ProjectsResponse,
  type SimpleResponse,
} from "@/lib/objects";
import { formatTimestamp, grpcTimeMillis } from "@/lib/time";

import { ConfirmButton } from "@/components/ConfirmButton";
import {
  DataTable,
  DataTablePagination,
  SortSelect,
  type SortOption,
} from "@/components/DataTable";
import { Error } from "@/components/Error";
import { Loading } from "@/components/Loading";
import { ProjectFormDialog } from "@/components/pages/admin/ProjectFormDialog";
import { ProjectIcon } from "@/components/ProjectIcon";
import { StatusPill } from "@/components/StatusPill";

const PROJECTS_KEY = ["admin", "projects"];
const EMPTY_PROJECTS: Project[] = [];
const PAGE_SIZE = 20;

function StatusBadge({ status }: { status: Project["status"] }) {
  const label = PROJECT_STATUS_LABELS[status] ?? "Unknown";
  if (status === ProjectStatus.Active) {
    return <StatusPill tone="success">{label}</StatusPill>;
  }
  if (status === ProjectStatus.Maintenance) {
    return <StatusPill tone="warning">{label}</StatusPill>;
  }
  return <StatusPill tone="neutral">{label}</StatusPill>;
}

type ProjectsTableMeta = {
  isDeleting: boolean;
  onDelete: (project: Project) => void;
};

const features = tableFeatures({
  tableMeta: metaHelper<ProjectsTableMeta>(),
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  sortFns: { alphanumeric: sortFn_alphanumeric, basic: sortFn_basic },
  rowPaginationFeature,
  paginatedRowModel: createPaginatedRowModel(),
});

const helper = createColumnHelper<typeof features, Project>();

const SORT_OPTIONS: SortOption[] = [
  { id: "name", label: "Name", asc: "A to Z", desc: "Z to A" },
  { id: "status", label: "Status", asc: "Active First", desc: "Hidden First" },
  { id: "updated", label: "Updated", asc: "Oldest", desc: "Newest" },
];

const HEAD_CLASSES: Record<string, string> = {
  name: "pl-4",
  actions: "pr-4 text-right",
};

const COLUMN_CLASSES: Record<string, string> = {
  name: "pl-4 xl:whitespace-normal",
  slug: "font-mono text-xs",
  url: "max-w-56 truncate text-xs",
  permissions: "max-w-56 whitespace-normal",
  updated: "text-muted-foreground text-xs",
  actions: "pr-4",
};

const getRowId = (project: Project) => String(project.id);

const columns = helper.columns([
  helper.accessor("name", {
    header: "Name",
    sortFn: "alphanumeric",
    cell: ({ row }) => {
      const project = row.original;
      return (
        <div>
          <div className="flex items-center justify-end gap-2 xl:justify-start">
            <ProjectIcon name={project.icon} className="size-4 text-lime-500" />
            <span className="font-medium">{project.name}</span>
          </div>
          {project.description && (
            <p
              className="text-muted-foreground mt-1 max-w-72 text-xs xl:truncate"
              title={project.description}
            >
              {project.description}
            </p>
          )}
        </div>
      );
    },
  }),
  helper.accessor("slug", {
    header: "Slug",
    enableSorting: false,
    cell: ({ row }) => <span translate="no">{row.original.slug}</span>,
  }),
  helper.accessor("url", {
    header: "URL",
    enableSorting: false,
    cell: ({ row }) => (
      <a
        href={row.original.url}
        target="_blank"
        rel="noopener noreferrer"
        className="text-lime-500 underline-offset-2 hover:underline"
        title={row.original.url}
        translate="no"
      >
        {row.original.url}
      </a>
    ),
  }),
  helper.display({
    id: "permissions",
    header: "Permissions",
    cell: ({ row }) => {
      const project = row.original;
      return project.permissions?.length ? (
        <ul
          aria-label={`${project.name} permissions`}
          className="flex flex-wrap justify-end gap-1 xl:justify-start"
        >
          {project.permissions.map((permission) => (
            <li key={permission.id} title={permission.description || undefined}>
              <StatusPill tone="neutral">{permission.name}</StatusPill>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-muted-foreground text-xs">None</span>
      );
    },
  }),
  helper.accessor("status", {
    header: "Status",
    sortFn: "basic",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  }),
  helper.accessor((project) => grpcTimeMillis(project.updated_at), {
    id: "updated",
    header: "Updated",
    sortFn: "basic",
    sortDescFirst: true,
    cell: ({ row }) => formatTimestamp(row.original.updated_at),
  }),
  helper.display({
    id: "actions",
    header: () => <span className="sr-only">Actions</span>,
    cell: ({ row, table }) => {
      const project = row.original;
      const meta = table.options.meta!;
      return (
        <div className="flex items-center justify-end gap-1">
          <ProjectFormDialog project={project} />
          <ConfirmButton
            label="Delete"
            icon={<Trash2 aria-hidden="true" />}
            ariaLabel={`Delete ${project.name}`}
            title={`Delete ${project.name}?`}
            description="It disappears from every user's Apps page and all grants to it are removed. The app itself and its data are not affected."
            confirmLabel="Delete Project"
            destructive
            disabled={meta.isDeleting}
            onConfirm={() => meta.onDelete(project)}
          />
        </div>
      );
    },
  }),
]);

function ProjectsTable({
  projects,
  ...meta
}: ProjectsTableMeta & { projects: Project[] }) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: PAGE_SIZE,
  });

  const table = useTable({
    features,
    data: projects,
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
      {projects.length > 1 && (
        <SortSelect
          options={SORT_OPTIONS}
          sorting={sorting}
          onSortingChange={setSorting}
          className="xl:hidden"
        />
      )}
      <DataTable
        table={table}
        label="Projects"
        headClasses={HEAD_CLASSES}
        columnClasses={COLUMN_CLASSES}
        empty="No projects yet."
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

export default function Projects() {
  const { data, isLoading, isError, refetch } = useDataQuery<
    null,
    ProjectsResponse
  >("auth", PROJECTS_KEY, "/admin/projects", false);

  const deleteProject = useDataMutation<{ id: number }, SimpleResponse>(
    "auth",
    "/admin/projects/delete",
    false,
    {
      invalidateKey: [PROJECTS_KEY, ["projects"], ["admin", "users"]],
      onSuccess: (response) => toast.success(response.message),
    },
  );

  if (isLoading) return <Loading content="projects" />;
  if (isError) {
    return <Error content="projects" onRetry={() => void refetch()} />;
  }

  const projects = data?.projects ?? EMPTY_PROJECTS;

  return (
    <div className="mx-auto flex w-full flex-col gap-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">Projects</h1>
          <p className="text-muted-foreground mt-1 text-xs">
            Apps listed in the Console and granted to users
          </p>
        </div>
        <ProjectFormDialog />
      </div>

      <ProjectsTable
        projects={projects}
        isDeleting={deleteProject.isPending}
        onDelete={(project) => deleteProject.mutate({ id: project.id })}
      />
    </div>
  );
}
