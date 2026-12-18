import { Ban } from "lucide-react";

import { type AccessToken } from "@/lib/objects";
import { formatTimestamp, grpcTimeMillis } from "@/lib/time";
import { scopeLabel, usesFolders } from "@/lib/token-scopes";
import type { McpApp } from "@/lib/types";

import { ConfirmButton } from "@/components/ConfirmButton";
import { StatusPill } from "@/components/StatusPill";
import { TokenDialog } from "@/components/pages/mcp/TokenDialog";

type TokenListProps = {
  apps: McpApp[];
  tokens: AccessToken[];
  now: number;
  isRevoking: boolean;
  onRevoke: (token: AccessToken) => void;
};

export function TokenList({
  apps,
  tokens,
  now,
  isRevoking,
  onRevoke,
}: TokenListProps) {
  return (
    <ul className="flex flex-col gap-3">
      {tokens.map((token) => {
        const expired = grpcTimeMillis(token.expires_at) <= now;
        const connected = Boolean(token.client_id);
        const folders = token.folders ?? [];
        return (
          <li
            key={token.id}
            className="flex items-start justify-between gap-3 rounded-md border border-neutral-800 bg-neutral-900/50 p-4"
          >
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 font-medium wrap-anywhere">
                  {token.name}
                </h3>
                {connected ? (
                  <StatusPill tone="neutral">Connected App</StatusPill>
                ) : (
                  <code
                    translate="no"
                    className="text-muted-foreground font-mono text-xs"
                  >
                    {token.hint}…
                  </code>
                )}
                {expired && <StatusPill tone="danger">Expired</StatusPill>}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {token.scopes.map((scope) => (
                  <StatusPill key={scope} tone="accent">
                    {scopeLabel(apps, scope)}
                  </StatusPill>
                ))}
              </div>
              {usesFolders(apps, token.scopes) && (
                <p className="text-muted-foreground text-xs wrap-anywhere">
                  {folders.length > 0
                    ? `Only in ${folders.join(", ")}`
                    : "All folders"}
                </p>
              )}
              <p className="text-muted-foreground text-xs">
                {expired ? "Expired" : "Expires"}{" "}
                {formatTimestamp(token.expires_at)} ·{" "}
                {token.last_used_at
                  ? `Last used ${formatTimestamp(token.last_used_at)}`
                  : "Never used"}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              {!expired && <TokenDialog apps={apps} token={token} />}
              <ConfirmButton
                label={connected ? "Disconnect App" : "Revoke Token"}
                ariaLabel={`${connected ? "Disconnect" : "Revoke"} ${token.name}`}
                icon={<Ban aria-hidden="true" />}
                confirmIcon={<Ban className="size-4" aria-hidden="true" />}
                title={connected ? "Disconnect app" : "Revoke token"}
                description={`"${token.name}" stops working immediately. This can't be undone.`}
                confirmLabel={connected ? "Disconnect" : "Revoke"}
                destructive
                disabled={isRevoking}
                onConfirm={() => onRevoke(token)}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
