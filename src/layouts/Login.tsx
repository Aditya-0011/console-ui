import { Outlet, useSearch } from "@tanstack/react-router";

import { useAuth } from "@/contexts/AuthContext";

export function LoginLayout() {
  const { isAuthenticated, mustChangePassword } = useAuth();
  const redirect = useSearch({
    from: "/_login",
    select: (search) => search.redirect,
  });

  // With ?redirect= the user came from another app whose session failed, so
  // keep the form visible and let them log in again.
  if (isAuthenticated && (mustChangePassword || !redirect)) {
    return null;
  }

  return (
    <main className="h-screen bg-neutral-950">
      <Outlet />
    </main>
  );
}
