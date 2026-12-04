import { Outlet } from "@tanstack/react-router";

import { useAuth } from "@/contexts/AuthContext";
import { SessionLoading } from "@/components/SessionLoading";

/** Only reachable while the account still has a temporary password. */
export function WelcomeLayout() {
  const { isAuthenticated, isVerifying, identity, mustChangePassword } =
    useAuth();

  if (!isAuthenticated || !identity) {
    return isVerifying ? <SessionLoading /> : null;
  }
  if (!mustChangePassword) {
    return null;
  }

  return (
    <main className="min-h-screen bg-neutral-950">
      <Outlet />
    </main>
  );
}
