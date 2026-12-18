import { useState, type ReactNode } from "react";
import { useSearch } from "@tanstack/react-router";
import { useForm } from "@tanstack/react-form";

import { Check, Plug, TriangleAlert, X } from "lucide-react";

import { useDataMutation, useDataQuery } from "@/api/handler";
import { useAuth } from "@/contexts/AuthContext";
import {
  accessTokenFormSchema,
  parseFolders,
  type ApproveConnectionRequest,
} from "@/lib/objects";
import {
  cancelButtonClass,
  inputClass,
  primaryButtonClass,
} from "@/lib/styles";
import { useMcpApps } from "@/hooks/use-mcp-apps";
import type {
  McpApp,
  ConnectDetails,
  ConnectRequest,
  ConnectResponse,
} from "@/lib/types";

import { Loading } from "@/components/Loading";
import {
  ExpiryField,
  FolderFields,
  ScopeFields,
} from "@/components/pages/mcp/AccessFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";

const UNSAFE_SCHEME = /^(javascript|data|vbscript|blob|file|about):/i;

function Panel({
  title,
  text,
  children,
}: {
  title: string;
  text: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center">
      <Card className="w-full border-none bg-inherit text-white ring-0">
        <CardContent className="flex flex-col gap-6">
          <div className="flex flex-col items-center gap-3 text-center">
            <Plug aria-hidden="true" className="size-10 text-lime-500" />
            <h1 className="text-xl font-semibold wrap-anywhere">{title}</h1>
            <p className="text-muted-foreground text-sm wrap-anywhere">
              {text}
            </p>
          </div>
          {children}
        </CardContent>
      </Card>
    </div>
  );
}

export default function Connect() {
  const { request } = useSearch({ from: "/_app/connect" });
  const { canUseMcp } = useAuth();
  const apps = useMcpApps();
  const { data, isLoading, error } = useDataQuery<
    ConnectRequest,
    ConnectDetails
  >("auth", ["connect"], "/connect/details", false, {
    enabled: Boolean(request) && canUseMcp,
    isQuery: true,
    variables: { request: request ?? "" },
    staleTime: Infinity,
  });
  const [finished, setFinished] = useState<"approved" | "declined" | null>(
    null,
  );

  if (!canUseMcp) {
    return (
      <Panel
        title="Access needed"
        text="Your account can't use any MCP server, so there is nothing to connect. Ask the administrator for access."
      />
    );
  }
  if (finished) {
    return (
      <Panel
        title={finished === "approved" ? "Connected" : "Not connected"}
        text="Going back to the app. You can close this tab once it opens."
      />
    );
  }
  if (isLoading || apps.isLoading) return <Loading content="request" />;
  if (!request || error || !data || apps.isError || !apps.data) {
    return (
      <Panel
        title="Can't connect"
        text={
          (error ?? apps.error)?.message ??
          "This link is incomplete. Start again from the app you want to connect."
        }
      />
    );
  }
  const app = apps.data.apps.find((entry) => entry.name === data.app);
  if (!app) {
    return (
      <Panel
        title={`${data.app_title} access needed`}
        text={`${data.name} asked for ${data.app_title}, which your account can't use. Ask the administrator for access.`}
      />
    );
  }
  return (
    <ConsentForm
      key={request}
      request={request}
      details={data}
      app={app}
      onFinished={setFinished}
    />
  );
}

function ConsentForm({
  request,
  details,
  app,
  onFinished,
}: {
  request: string;
  details: ConnectDetails;
  app: McpApp;
  onFinished: (result: "approved" | "declined") => void;
}) {
  const { identity } = useAuth();
  const approve = useDataMutation<ApproveConnectionRequest, ConnectResponse>(
    "auth",
    "/connect/approve",
    false,
    { invalidateKey: [["tokens"]] },
  );
  const deny = useDataMutation<ConnectRequest, ConnectResponse>(
    "auth",
    "/connect/deny",
    false,
  );
  const isPending = approve.isPending || deny.isPending;

  const leave = (url: string, result: "approved" | "declined") => {
    onFinished(result);
    if (!UNSAFE_SCHEME.test(url)) window.location.assign(url);
  };

  const showFolders = app.folders;
  const requested = details.scopes.filter((scope) =>
    app.scopes.some(
      (entry) => entry.value === scope && entry.available && !entry.by_hand,
    ),
  );
  const fallback = app.scopes.find((entry) => entry.available);
  const { Field: FormField, handleSubmit } = useForm({
    defaultValues: {
      name: details.name,
      scopes:
        requested.length > 0 ? requested : fallback ? [fallback.value] : [],
      limited: false,
      folders: "",
      expires_in_days: 90 as number,
    },
    validators: {
      onSubmit: accessTokenFormSchema(
        showFolders ? app.scopes.map((s) => s.value) : [],
      ),
    },
    onSubmit: async ({ value }) => {
      try {
        const response = await approve.mutateAsync({
          request,
          name: value.name.trim(),
          scopes: value.scopes,
          folders:
            showFolders && value.limited ? parseFolders(value.folders) : [],
          expires_in_days: value.expires_in_days,
        });
        leave(response.redirect_url, "approved");
      } catch {
        return;
      }
    },
  });

  const handleDeny = async () => {
    try {
      const response = await deny.mutateAsync({ request });
      leave(response.redirect_url, "declined");
    } catch {
      return;
    }
  };

  const destination = {
    web: details.redirect_to,
    local: `an app on this computer (${details.redirect_to})`,
    app: `an installed app (${details.redirect_to})`,
  }[details.redirect_kind];

  return (
    <Panel
      title={`Connect ${details.name}?`}
      text={
        <>
          It wants to use {app.subject} as{" "}
          <span className="text-white">{identity?.email ?? "you"}</span>.
          {app.notice && ` ${app.notice}`}
        </>
      }
    >
      <div className="flex gap-3 rounded-md border border-neutral-800 bg-neutral-900/50 p-4 text-sm">
        <TriangleAlert
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-amber-400"
        />
        <div className="flex min-w-0 flex-col gap-1 wrap-anywhere">
          <p>
            Access goes to <strong>{destination}</strong>
          </p>
          <p className="text-muted-foreground text-xs">
            {details.client_host
              ? `App identified by ${details.client_host}. `
              : "The app chose its own name and it isn't verified. "}
            Only continue if you just started this from the app yourself.
          </p>
        </div>
      </div>
      <form
        noValidate
        className="flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          void handleSubmit();
        }}
      >
        <FieldGroup>
          <FormField
            name="name"
            children={(field) => {
              const isInvalid = field.state.meta.errors.length > 0;
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="connect-name">Name</FieldLabel>
                  <Input
                    id="connect-name"
                    name={field.name}
                    autoComplete="off"
                    maxLength={60}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    aria-invalid={isInvalid}
                    disabled={isPending}
                    required
                    className={inputClass}
                  />
                  {isInvalid && <FieldError errors={field.state.meta.errors} />}
                </Field>
              );
            }}
          />
          <FormField
            name="scopes"
            children={(field) => (
              <ScopeFields
                apps={[app]}
                value={field.state.value}
                onChange={field.handleChange}
                errors={field.state.meta.errors}
                disabled={isPending}
              />
            )}
          />
          {showFolders && (
            <FormField
              name="limited"
              children={(limited) => (
                <FormField
                  name="folders"
                  children={(folders) => (
                    <FolderFields
                      limited={limited.state.value}
                      onLimitedChange={limited.handleChange}
                      value={folders.state.value}
                      onChange={folders.handleChange}
                      onBlur={folders.handleBlur}
                      errors={folders.state.meta.errors}
                      disabled={isPending}
                    />
                  )}
                />
              )}
            />
          )}
          <FormField
            name="expires_in_days"
            children={(field) => (
              <ExpiryField
                value={field.state.value}
                onChange={field.handleChange}
                disabled={isPending}
              />
            )}
          />
        </FieldGroup>
        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => void handleDeny()}
            className={cancelButtonClass}
          >
            <X className="size-4" aria-hidden="true" />
            Decline
          </Button>
          <Button
            type="submit"
            disabled={isPending}
            className={primaryButtonClass}
          >
            <Check data-icon="inline-start" aria-hidden="true" />
            {approve.isPending ? "Connecting…" : "Connect"}
          </Button>
        </div>
      </form>
    </Panel>
  );
}
