import { useSyncExternalStore } from "react";

import {
  authStore,
  canPublishNotes,
  canUseApiKey,
  canUseMcp,
  isAdmin,
} from "@/lib/auth";

export function useAuth() {
  const { isAuthenticated, isVerifying, identity, signedOut } =
    useSyncExternalStore(authStore.subscribe, authStore.getSnapshot);
  return {
    isAuthenticated,
    isVerifying,
    identity,
    signedOut,
    isAdmin: isAdmin(identity),
    canUseApiKey: canUseApiKey(identity),
    canUseMcp: canUseMcp(identity),
    canPublishNotes: canPublishNotes(identity),
    mustChangePassword: identity?.must_change_password ?? false,
    login: authStore.login,
    logout: authStore.logout,
    completeFirstLogin: authStore.completeFirstLogin,
  };
}
