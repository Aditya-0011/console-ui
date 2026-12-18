import type { McpApp } from "@/lib/types";

export function allScopes(apps: readonly McpApp[]): string[] {
  return apps.flatMap((app) => app.scopes.map((scope) => scope.value));
}

export function appOfScope(
  apps: readonly McpApp[],
  scope: string,
): McpApp | undefined {
  return apps.find((app) => app.scopes.some((entry) => entry.value === scope));
}

export function scopeLabel(apps: readonly McpApp[], scope: string): string {
  const app = appOfScope(apps, scope);
  const entry = app?.scopes.find((item) => item.value === scope);
  return app && entry ? `${app.title} ${entry.label}` : scope;
}

export function folderScopes(apps: readonly McpApp[]): string[] {
  return allScopes(apps.filter((app) => app.folders));
}

export function usesFolders(
  apps: readonly McpApp[],
  scopes: readonly string[],
): boolean {
  const scoped = folderScopes(apps);
  return scopes.some((scope) => scoped.includes(scope));
}

export function defaultScopes(apps: readonly McpApp[]): string[] {
  const first = apps[0]?.scopes.find((scope) => scope.available);
  return first ? [first.value] : [];
}
