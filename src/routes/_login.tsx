import { createFileRoute, redirect } from "@tanstack/react-router";

import { LoginLayout } from "@/layouts/Login";
import { consoleNextPath } from "@/lib/redirect";
import { validateRedirectSearch } from "@/lib/search";

export const Route = createFileRoute("/_login")({
  validateSearch: validateRedirectSearch,
  beforeLoad: ({ context, search }) => {
    const { isAuthenticated, identity } = context.auth.getSnapshot();
    if (!isAuthenticated) return;
    if (identity?.must_change_password) {
      throw redirect({ to: "/welcome", search });
    }
    if (!search.redirect) {
      throw redirect({ href: consoleNextPath(search.next) });
    }
  },
  component: LoginLayout,
});
