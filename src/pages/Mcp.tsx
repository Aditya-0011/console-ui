import { useState } from "react";
import { toast } from "sonner";

import { useDataMutation, useDataQuery } from "@/api/handler";
import { useMcpApps } from "@/hooks/use-mcp-apps";
import {
  MAX_ACCESS_TOKENS,
  type AccessTokensResponse,
  type SimpleResponse,
} from "@/lib/objects";

import { Connection } from "@/components/pages/mcp/Connection";
import { NewTokenDialog } from "@/components/pages/mcp/NewTokenDialog";
import { TokenDialog } from "@/components/pages/mcp/TokenDialog";
import { TokenList } from "@/components/pages/mcp/TokenList";
import { Loading } from "@/components/Loading";
import { Error } from "@/components/Error";

export default function Mcp() {
  const mcpApps = useMcpApps();
  const { data, isLoading, isError, refetch, dataUpdatedAt } = useDataQuery<
    null,
    AccessTokensResponse
  >("auth", ["tokens"], "/tokens", false);

  const [secret, setSecret] = useState<string | null>(null);

  const { mutate: revoke, isPending: isRevoking } = useDataMutation<
    { id: number },
    SimpleResponse
  >("auth", "/tokens/revoke", false, {
    invalidateKey: [["tokens"]],
    onSuccess: (response) =>
      toast.success(response.message || "Access revoked"),
  });

  if (isLoading || mcpApps.isLoading) {
    return <Loading content="tokens" />;
  }

  if (isError || !data || mcpApps.isError || !mcpApps.data) {
    return (
      <Error
        content="tokens"
        onRetry={() => {
          void refetch();
          void mcpApps.refetch();
        }}
      />
    );
  }

  const apps = mcpApps.data.apps;

  const tokens = data.tokens ?? [];

  return (
    <div className="flex w-full flex-col gap-6 text-white">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold sm:text-3xl">MCP Access</h1>
          <p className="text-muted-foreground mt-1 text-xs">
            Let AI assistants work with{" "}
            {apps.map((app) => app.subject).join(" and ")}
          </p>
        </div>
        <TokenDialog
          apps={apps}
          disabled={tokens.length >= MAX_ACCESS_TOKENS}
          onCreated={setSecret}
        />
      </div>
      <Connection apps={apps} />
      {tokens.length === 0 ? (
        <p className="text-muted-foreground py-6 text-center text-sm">
          Nothing connected yet. Apps you connect and tokens you create appear
          here.
        </p>
      ) : (
        <TokenList
          apps={apps}
          tokens={tokens}
          now={dataUpdatedAt}
          isRevoking={isRevoking}
          onRevoke={(token) => revoke({ id: token.id })}
        />
      )}
      <NewTokenDialog secret={secret} onClose={() => setSecret(null)} />
    </div>
  );
}
