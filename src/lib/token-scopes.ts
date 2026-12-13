export const PUBLISH_SCOPE = "folio.publish";

export const TOKEN_SCOPES = [
  {
    value: "folio.read",
    label: "Read",
    description: "List notes and read their content",
  },
  { value: "folio.create", label: "Create", description: "Add new notes" },
  {
    value: "folio.edit",
    label: "Edit",
    description: "Append, replace a passage or rewrite a note",
  },
  {
    value: "folio.organise",
    label: "Organise",
    description: "Rename notes and move them between folders",
  },
  {
    value: PUBLISH_SCOPE,
    label: "Publish",
    description: "Create and remove public links",
  },
] as const;

export function scopeLabel(scope: string): string {
  return TOKEN_SCOPES.find((entry) => entry.value === scope)?.label ?? scope;
}
