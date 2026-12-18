import { Copy } from "lucide-react";

import { accentActionClass } from "@/lib/styles";
import type { McpApp } from "@/lib/types";
import { copyText } from "@/lib/utils";

import { IconTooltip } from "@/components/IconTooltip";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const AUTH_HEADER = "Authorization: Bearer YOUR_TOKEN";

function exampleConfig(apps: readonly McpApp[]): string {
  return JSON.stringify(
    {
      mcpServers: Object.fromEntries(
        apps.map((app) => [
          app.name,
          {
            type: "http",
            url: app.url,
            headers: { Authorization: "Bearer YOUR_TOKEN" },
          },
        ]),
      ),
    },
    null,
    2,
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-sm">{label}</span>
      <div className="flex items-center justify-between gap-2 rounded-md border border-neutral-800 bg-neutral-900/50 py-1 pr-1 pl-3">
        <code
          translate="no"
          className="min-w-0 py-1 font-mono text-xs break-all whitespace-pre-wrap text-lime-400"
        >
          {value}
        </code>
        <IconTooltip label={`Copy ${label}`}>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={`Copy ${label}`}
            onClick={() => copyText(value, `${label} copied`)}
            className={accentActionClass}
          >
            <Copy aria-hidden="true" />
          </Button>
        </IconTooltip>
      </div>
    </div>
  );
}

export function Connection({ apps }: { apps: McpApp[] }) {
  const notices = apps.flatMap((app) => (app.notice ? [app.notice] : []));

  return (
    <Card className="bg-muted/5 ring ring-white/10">
      <CardHeader>
        <CardTitle className="text-lg leading-tight font-semibold tracking-tight">
          <h2>Connect a Client</h2>
        </CardTitle>
        <CardDescription>
          {apps.length > 1
            ? "Add a server URL to your app and sign in when it asks. Each server is connected separately."
            : "Add the server URL to your app and sign in when it asks."}{" "}
          Anything the assistant reads is sent to its AI provider.
          {notices.map((notice) => ` ${notice}`).join("")}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {apps.map((app) => (
          <CopyRow
            key={app.name}
            label={apps.length > 1 ? `${app.title} Server URL` : "Server URL"}
            value={app.url}
          />
        ))}
        <p className="text-muted-foreground text-xs">
          If your app can&apos;t sign in, create a token and send it as a header
          instead.
        </p>
        <CopyRow label="Header" value={AUTH_HEADER} />
        <CopyRow label="Example Config" value={exampleConfig(apps)} />
        <p className="text-muted-foreground text-xs">
          Replace YOUR_TOKEN with a token from this page. Some clients use
          different key names, so check your client&apos;s MCP documentation.
        </p>
      </CardContent>
    </Card>
  );
}
