"use client";

import { authClient } from "@/lib/auth-client";
import type { NavUser } from "./nav-items";

// Navbar identity: server-rendered `initialUser` is the first-paint source,
// but the live Better Auth session wins as soon as it resolves so login,
// registration, OAuth redirect, profile updates, and logout reflect
// immediately without a manual refresh. When the session definitively
// resolves to "no user" (post-logout), the stale server prop is dropped.
//
// Role-safety rule: `initialUser` comes from a fresh server-side DB read
// (disableCookieCache) at render time, while the client session may lag
// (e.g. a session snapshot taken before an admin promotion). When both
// describe the SAME user, server-managed fields (role, sellerStatus,
// blocked/banned) from `initialUser` always win — a stale client session
// can never downgrade admin→user. Different user id (account switch) or no
// initial user → the live session is used as-is.
export function mergeNavUser(
  initialUser: NavUser | null,
  live: NavUser | undefined,
): NavUser {
  const merged: NavUser = { ...(initialUser ?? {}), ...live };
  if (
    initialUser &&
    live?.id &&
    initialUser.id &&
    String(initialUser.id) === String(live.id)
  ) {
    if (initialUser.role) merged.role = initialUser.role;
    if (initialUser.sellerStatus !== undefined)
      merged.sellerStatus = initialUser.sellerStatus;
    if (initialUser.isBlocked !== undefined)
      merged.isBlocked = initialUser.isBlocked;
    if (initialUser.isBanned !== undefined)
      merged.isBanned = initialUser.isBanned;
  }
  return merged;
}

export function useNavUser(initialUser: NavUser | null): NavUser | null {
  const { data, isPending } = authClient.useSession();
  const live = data?.user as NavUser | undefined;
  if (live) return mergeNavUser(initialUser, live);
  if (!isPending && data === null) return null;
  return initialUser;
}
