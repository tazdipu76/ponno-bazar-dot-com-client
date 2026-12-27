"use client";

import { authClient } from "@/lib/auth-client";
import type { NavUser } from "./nav-items";

// Navbar identity: server-rendered `initialUser` is the first-paint source,
// but the live Better Auth session wins as soon as it resolves so login,
// registration, OAuth redirect, profile updates, and logout reflect
// immediately without a manual refresh. When the session definitively
// resolves to "no user" (post-logout), the stale server prop is dropped.
export function useNavUser(initialUser: NavUser | null): NavUser | null {
  const { data, isPending } = authClient.useSession();
  const live = data?.user as NavUser | undefined;
  if (live) return { ...(initialUser ?? {}), ...live };
  if (!isPending && data === null) return null;
  return initialUser;
}
