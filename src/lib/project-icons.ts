export const PROJECT_ICON_PATTERN = /^[a-z0-9-]{1,32}$/;

export const DEFAULT_PROJECT_ICON = "box";

export function isProjectIconName(value: string): boolean {
  return PROJECT_ICON_PATTERN.test(value);
}
