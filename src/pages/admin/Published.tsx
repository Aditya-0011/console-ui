import { useSearchParams } from "react-router";
import { toast } from "sonner";

import { RotateCw } from "lucide-react";

import {
  OFFLINE_MESSAGE,
  describeError,
  useDataMutation,
  useDataQuery,
} from "@/api/handler";
import {
  ADMIN_USERS_KEY,
  AllPublishedNotesResponseSchema,
  FetchError,
  PUBLISHED_KEY,
  QUOTA_KEY,
  type AdminUnpublishRequest,
  type SimpleResponse,
  type User,
  type UsersResponse,
} from "@/lib/objects";

import { Button } from "@/components/ui/button";
import { Loading } from "@/components/Loading";
import {
  PublishedTable,
  type PublishedRow,
} from "@/components/pages/admin/PublishedTable";

const EMPTY_USERS: User[] = [];

function publishedErrorMessage(error: unknown): string {
  if (error instanceof FetchError) {
    if (error.status === 0) return OFFLINE_MESSAGE;
    if (error.status === 403) {
      return "You don't have permission to manage published notes.";
    }
    if (error.status === 503) {
      return "Tools is unavailable right now, try again.";
    }
  }
  return describeError(error);
}

function userLabel(id: number, email: string | null | undefined): string {
  return email ?? `User #${id}`;
}

function parseUserId(value: string | null): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export default function Published() {
  const [searchParams, setSearchParams] = useSearchParams();
  const userId = parseUserId(searchParams.get("user"));

  const published = useDataQuery<null, unknown>(
    "tools",
    PUBLISHED_KEY,
    "/admin/folio/published/all",
    false,
    { staleTime: 0 },
  );
  const users = useDataQuery<null, UsersResponse>(
    "auth",
    ADMIN_USERS_KEY,
    "/admin/users",
    false,
    { staleTime: 30 * 1000 },
  );

  const unpublish = useDataMutation<AdminUnpublishRequest, SimpleResponse>(
    "tools",
    "/admin/folio/unpublish",
    false,
    { invalidateKey: [PUBLISHED_KEY, QUOTA_KEY] },
  );

  const parsed =
    published.data === undefined
      ? null
      : AllPublishedNotesResponseSchema.safeParse(published.data);

  const header = (
    <div>
      <h1 className="text-2xl font-semibold sm:text-3xl">Published Notes</h1>
      <p className="text-muted-foreground mt-1 text-xs">
        Folio notes shared as public links, newest first
      </p>
    </div>
  );

  if (published.isLoading || users.isLoading) {
    return <Loading content="published notes" />;
  }

  if (published.isError || !parsed?.success) {
    const message = published.isError
      ? publishedErrorMessage(published.error)
      : "Tools sent a response the Console doesn't understand.";
    return (
      <div className="mx-auto flex w-full flex-col gap-6 text-white">
        {header}
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-md border border-red-500/30 bg-red-500/5 p-3"
        >
          <p className="text-sm text-red-400">
            Unable to load published notes. {message}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void published.refetch()}
            disabled={published.isFetching}
            className="rounded-md border-lime-500/20 bg-lime-500/5 text-lime-500 hover:border-lime-500/50 hover:bg-lime-500/10 hover:text-lime-400"
          >
            <RotateCw data-icon="inline-start" aria-hidden="true" />
            {published.isFetching ? "Retrying…" : "Retry"}
          </Button>
        </div>
      </div>
    );
  }

  const { publishing_enabled: enabled, notes } = parsed.data;
  const emails = new Map(
    (users.data?.users ?? EMPTY_USERS).map((user) => [user.id, user.email]),
  );

  const rows: PublishedRow[] = notes.map((note) => {
    const email = emails.get(note.user_id) ?? null;
    return {
      ...note,
      email,
      owner: userLabel(note.user_id, email),
      displayTitle: note.title || "Untitled",
      displayFolder: note.folder || "Top level",
    };
  });

  const userIds = new Set(rows.map((row) => row.user_id));
  if (userId !== null) userIds.add(userId);
  const userOptions = [...userIds]
    .map((id) => ({
      value: String(id),
      label: userLabel(id, emails.get(id)),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));

  const setUser = (next: number | null) =>
    setSearchParams(
      (current) => {
        const params = new URLSearchParams(current);
        if (next === null) params.delete("user");
        else params.set("user", String(next));
        return params;
      },
      { replace: true },
    );

  return (
    <div className="mx-auto flex w-full flex-col gap-6 text-white">
      {header}

      {!enabled && (
        <p
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-400"
        >
          Publishing isn&apos;t configured on the server, so notes can&apos;t be
          unpublished right now.
        </p>
      )}

      {users.isError && (
        <p
          role="status"
          className="rounded-md border border-amber-500/30 bg-amber-500/5 p-3 text-xs text-amber-400"
        >
          Couldn&apos;t load the user list, so notes show user ids instead of
          emails.
        </p>
      )}

      <PublishedTable
        rows={rows}
        userOptions={userOptions}
        userId={userId}
        onUserChange={setUser}
        enabled={enabled}
        isUnpublishing={unpublish.isPending}
        onUnpublish={(row) =>
          unpublish.mutate(
            { target_user_id: row.user_id, id: row.id },
            {
              onSuccess: () =>
                toast.success(`Unpublished “${row.displayTitle}”`),
            },
          )
        }
      />
    </div>
  );
}
