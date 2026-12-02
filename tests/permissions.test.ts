import { describe, expect, test } from "bun:test";

import {
  canPublishFolio,
  canUseFolio,
  orderedPermissions,
  prunePermissions,
} from "@/lib/permissions";
import {
  ProjectStatus,
  Role,
  UserStatus,
  type Project,
  type User,
} from "@/lib/types";

const tools: Project = {
  id: 1,
  slug: "tools",
  name: "Tools",
  description: "",
  url: "",
  icon: "wrench",
  status: ProjectStatus.Active,
  created_at: "2026-01-01T00:00:00Z",
  updated_at: "2026-01-01T00:00:00Z",
  permissions: [
    { id: 10, slug: "folio", name: "Folio" },
    { id: 11, slug: "stencil", name: "Stencil" },
    { id: 12, slug: "folio-publish", name: "Folio publishing" },
  ],
};

const wallet: Project = {
  ...tools,
  id: 2,
  slug: "wallet",
  name: "Wallet",
  permissions: [],
};

function user(overrides: Partial<User>): User {
  return {
    id: 5,
    email: "user@example.com",
    role: Role.Tenant,
    status: UserStatus.Active,
    must_change_password: false,
    project_ids: [1],
    permission_ids: [],
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("orderedPermissions", () => {
  test("nests publishing under Folio", () => {
    const entries = orderedPermissions(tools);
    expect(
      entries.map((entry) => [entry.permission.slug, entry.depth]),
    ).toEqual([
      ["folio", 0],
      ["folio-publish", 1],
      ["stencil", 0],
    ]);
    expect(entries[1].requires?.slug).toBe("folio");
  });

  test("leaves other projects flat", () => {
    const other = { ...tools, slug: "other" };
    expect(orderedPermissions(other).every((entry) => entry.depth === 0)).toBe(
      true,
    );
  });
});

describe("prunePermissions", () => {
  const projects = [tools, wallet];

  test("drops publishing without Folio", () => {
    expect(prunePermissions(projects, new Set([1]), new Set([11, 12]))).toEqual(
      [11],
    );
  });

  test("keeps publishing with Folio", () => {
    expect(prunePermissions(projects, new Set([1]), new Set([10, 12]))).toEqual(
      [10, 12],
    );
  });

  test("drops permissions of unselected projects", () => {
    expect(prunePermissions(projects, new Set([2]), new Set([10, 12]))).toEqual(
      [],
    );
  });
});

describe("canPublishFolio", () => {
  const projects = [tools];

  test("needs Folio and publishing", () => {
    expect(canPublishFolio(user({ permission_ids: [12] }), projects)).toBe(
      false,
    );
    expect(canPublishFolio(user({ permission_ids: [10] }), projects)).toBe(
      false,
    );
    expect(canPublishFolio(user({ permission_ids: [10, 12] }), projects)).toBe(
      true,
    );
    expect(canUseFolio(user({ permission_ids: [10, 12] }), projects)).toBe(
      true,
    );
  });

  test("needs the tools project", () => {
    expect(
      canPublishFolio(
        user({ project_ids: [], permission_ids: [10, 12] }),
        projects,
      ),
    ).toBe(false);
  });

  test("admins can always publish", () => {
    expect(
      canPublishFolio(user({ role: Role.Admin, project_ids: [] }), projects),
    ).toBe(true);
  });
});
