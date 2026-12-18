/**
 * Wire types shared with the gateway (protojson: snake_case, enums as
 * numbers, timestamps as RFC3339 strings). Kept free of zod so the eagerly
 * loaded auth/API layer doesn't pull the validation library into the entry.
 */
import type { GrpcTimestamp } from "@/lib/time";

export const PASSWORD_MAX_LENGTH = 128;
export const NEW_PASSWORD_MIN_LENGTH = 12;

/* ------------------------------------------------------------------ enums */

export const Role = { Admin: 1, Tenant: 2 } as const;
export type Role = (typeof Role)[keyof typeof Role];

export const UserStatus = { Active: 1, Disabled: 2 } as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const ProjectStatus = { Active: 1, Maintenance: 2, Hidden: 3 } as const;
export type ProjectStatus = (typeof ProjectStatus)[keyof typeof ProjectStatus];

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  [ProjectStatus.Active]: "Active",
  [ProjectStatus.Maintenance]: "Maintenance",
  [ProjectStatus.Hidden]: "Hidden",
};

/* ------------------------------------------------------- response shapes */

export type Identity = {
  user_id: number;
  email: string;
  role: Role;
  must_change_password: boolean;
  /** Slugs of the projects this user can open. */
  projects: string[];
  permissions?: string[];
  /** MCP servers this account can use, from the gateway. */
  mcp_apps?: string[];
};

export type SessionIdentity = Identity & { session_id: string };

export type Permission = {
  id: number;
  slug: string;
  name: string;
  description?: string;
};

export type Project = {
  id: number;
  slug: string;
  name: string;
  description: string;
  url: string;
  icon: string;
  status: ProjectStatus;
  created_at: GrpcTimestamp;
  updated_at: GrpcTimestamp;
  permissions?: Permission[];
};

export type User = {
  id: number;
  email: string;
  role: Role;
  status: UserStatus;
  must_change_password: boolean;
  project_ids: number[];
  permission_ids?: number[];
  created_at: GrpcTimestamp;
  last_login_at?: GrpcTimestamp;
};

export type DeviceSession = {
  id: string;
  current: boolean;
  created_at: GrpcTimestamp;
  last_seen_at: GrpcTimestamp;
  ip: string;
  user_agent: string;
};

export type SimpleResponse = { message: string };
export type ProjectsResponse = { projects: Project[] };
export type UsersResponse = { users: User[] };
export type SessionsResponse = { sessions: DeviceSession[] };
export type RecoveryCodesResponse = { codes: string[] };
export type RecoveryCodesStatus = {
  remaining: number;
  generated_at?: GrpcTimestamp;
};
/** protojson omits empty fields: no key_hint means no key yet. */
export type GetKeyResponse = {
  key_hint?: string;
  updated_at?: GrpcTimestamp;
  origins?: string[];
};
export type KeyOriginsResponse = { origins?: string[] };
export type RotateKeyResponse = { key: string; updated_at: GrpcTimestamp };
export type AccessToken = {
  id: number;
  name: string;
  hint?: string;
  client_id?: string;
  scopes: string[];
  folders?: string[];
  created_at: GrpcTimestamp;
  expires_at: GrpcTimestamp;
  last_used_at?: GrpcTimestamp;
};
export type ConnectRequest = { request: string };
export type McpScope = {
  value: string;
  label: string;
  description: string;
  by_hand: boolean;
  available: boolean;
  missing?: string;
};
export type McpApp = {
  name: string;
  title: string;
  subject: string;
  notice?: string;
  url: string;
  folders: boolean;
  scopes: McpScope[];
};
export type McpAppsResponse = { apps: McpApp[] };
export type ConnectDetails = {
  app: string;
  app_title: string;
  name: string;
  client_host?: string;
  redirect_kind: "web" | "local" | "app";
  redirect_to: string;
  scopes: string[];
};
export type ConnectResponse = { redirect_url: string };
export type AccessTokensResponse = { tokens?: AccessToken[] };
export type CreateAccessTokenResponse = { token: AccessToken; secret: string };
export type AddUserResponse = { user: User; temporary_password: string };
export type TemporaryPasswordResponse = { temporary_password: string };
export type NoteQuota = {
  max_notes?: number;
  max_bytes?: number;
  used_notes?: number;
  used_bytes?: number;
  max_published?: number;
  used_published?: number;
};
export type AdminUnpublishRequest = { target_user_id: number; id: number };

export const DATA_SERVICES = ["manager", "wallet", "tools"] as const;
export type DataService = (typeof DATA_SERVICES)[number];
export const DATA_SERVICE_LABELS: Record<DataService, string> = {
  manager: "Manager portfolio",
  wallet: "Wallet",
  tools: "Tools",
};

export type OrphanService = {
  service: DataService;
  user_ids: number[];
  error?: string;
};
export type OrphansResponse = { services: OrphanService[] };
export type PurgeOrphanRequest = {
  service: DataService;
  target_user_id: number;
};

export class FetchError extends Error {
  status: number;
  body: Record<string, unknown> | null;
  constructor(
    message: string,
    status: number,
    body: Record<string, unknown> | null = null,
  ) {
    super(message);
    this.name = "FetchError";
    this.status = status;
    this.body = body;
  }
}

/** Services named in a partial delete failure (`502 { failed: [...] }`). */
export function failedServices(error: unknown): DataService[] {
  if (!(error instanceof FetchError)) return [];
  const failed = error.body?.failed;
  if (!Array.isArray(failed)) return [];
  return failed.filter((name): name is DataService =>
    (DATA_SERVICES as readonly unknown[]).includes(name),
  );
}
