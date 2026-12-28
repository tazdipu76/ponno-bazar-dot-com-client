// biome-ignore-all lint/correctness/useExhaustiveDependencies: avatar reset effect intentionally keyed on url/email
"use client";

import { Menu as MenuIcon, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { dashboardPathForRole } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import HeaderSearch from "./HeaderSearch";
import { type NavUser, PUBLIC_NAV_LINKS } from "./nav-items";
import { useNavUser } from "./useNavUser";

type MobileNavMenuProps = {
  initialUser: NavUser | null;
  dashboardPath: string;
};

export default function MobileNavMenu({
  initialUser,
  dashboardPath,
}: MobileNavMenuProps) {
  // Server prop is first-paint identity; live session keeps it in sync
  // immediately after authentication changes (see useNavUser).
  const user = useNavUser(initialUser);
  const dashboard = user ? dashboardPathForRole(user.role) : dashboardPath;
  const avatarSrc =
    user?.image && /^https?:\/\//i.test(user.image) ? user.image : null;
  const [imgError, setImgError] = useState(false);
  useEffect(() => setImgError(false), [avatarSrc, user?.email]);

  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const menuRef = useRef<HTMLDivElement>(null);

  // Close on route change, Escape, outside tap, or when the viewport grows
  // to desktop size (hamburger/panel are lg:hidden).
  useEffect(() => setMobileOpen(false), [pathname]);
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    const onPointer = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMobileOpen(false);
      }
    };
    const mq = window.matchMedia("(min-width: 1024px)");
    const onMq = () => {
      if (mq.matches) setMobileOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onPointer);
    mq.addEventListener("change", onMq);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onPointer);
      mq.removeEventListener("change", onMq);
    };
  }, [mobileOpen]);

  const linkClass = (href: string) =>
    `flex min-h-11 items-center rounded-lg px-3 py-2.5 hover:bg-muted ${
      pathname === href ? "bg-muted font-semibold text-primary" : ""
    }`;

  const logout = async () => {
    await authClient.signOut();
    toast.success("Logged out");
    setMobileOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <div ref={menuRef} className="contents">
      <button
        type="button"
        aria-label="Toggle menu"
        aria-expanded={mobileOpen}
        aria-controls="mobile-nav-menu"
        onClick={() => setMobileOpen((v) => !v)}
        className="inline-flex h-11 w-11 items-center justify-center rounded-lg border lg:hidden"
      >
        {mobileOpen ? (
          <X className="h-5 w-5" />
        ) : (
          <MenuIcon className="h-5 w-5" />
        )}
      </button>

      {mobileOpen && (
        <nav
          id="mobile-nav-menu"
          aria-label="Mobile navigation"
          className="absolute left-0 top-full max-h-[calc(100dvh-4rem)] w-full overflow-y-auto border-t bg-background px-4 py-3 shadow-lg lg:hidden"
        >
          <div className="flex flex-col gap-1 text-base font-medium sm:text-sm">
            <div className="px-1 pb-2 md:hidden">
              <HeaderSearch />
            </div>
            {PUBLIC_NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={linkClass(item.href)}
              >
                {item.label}
              </Link>
            ))}

            {user ? (
              <>
                <div className="flex items-center gap-3 rounded-lg px-3 py-2">
                  {avatarSrc && !imgError ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={avatarSrc}
                      src={avatarSrc}
                      alt=""
                      referrerPolicy="no-referrer"
                      onError={() => setImgError(true)}
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                      {(user.name || user.email || "P")[0]?.toUpperCase()}
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">
                      {user.name || user.email}
                    </span>
                    <span className="block text-xs capitalize text-muted-foreground">
                      {user.role || "user"}
                    </span>
                  </span>
                </div>
                <Link
                  href={dashboard}
                  onClick={() => setMobileOpen(false)}
                  className={linkClass(dashboard)}
                >
                  Dashboard
                </Link>
                <Link
                  href="/dashboard/user/orders"
                  onClick={() => setMobileOpen(false)}
                  className={linkClass("/dashboard/user/orders")}
                >
                  My Orders
                </Link>
                {user.role === "seller" && (
                  <Link
                    href="/dashboard/seller/listings"
                    onClick={() => setMobileOpen(false)}
                    className={linkClass("/dashboard/seller/listings")}
                  >
                    My Listings
                  </Link>
                )}
                <Link
                  href="/profile"
                  onClick={() => setMobileOpen(false)}
                  className={linkClass("/profile")}
                >
                  Profile Settings
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-left text-destructive hover:bg-muted"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className={linkClass("/login")}
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center justify-center rounded-lg bg-primary px-3 py-2.5 text-center font-semibold text-primary-foreground"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </nav>
      )}
    </div>
  );
}
