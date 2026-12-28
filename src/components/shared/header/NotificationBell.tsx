"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

interface Notif {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead?: boolean;
  createdAt?: string;
}

// Header notification bell: signed-in only. Loads unread count + recent
// notifications from the backend; clicking an item marks it read and
// navigates to its link when present.
export default function NotificationBell() {
  const { data: session } = authClient.useSession();
  const signedIn = Boolean(session?.user);
  const [items, setItems] = useState<Notif[]>([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();

  const load = useCallback(async () => {
    try {
      const d = await apiFetch<{ notifications: Notif[]; unread: number }>(
        "/api/notifications",
      );
      setItems(d.notifications || []);
      setUnread(d.unread || 0);
    } catch {
      // Header widget: failures stay silent (page content unaffected).
    }
  }, []);

  useEffect(() => {
    if (signedIn) void load();
  }, [signedIn, load]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node))
        setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const markRead = async (n: Notif) => {
    setOpen(false);
    if (!n.isRead) {
      setItems((prev) =>
        prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)),
      );
      setUnread((c) => Math.max(0, c - 1));
      await apiFetch(`/api/notifications/${n._id}/read`, {
        method: "PATCH",
      }).catch(() => {});
    }
    if (n.link) router.push(n.link);
  };

  if (!signedIn) return null;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        aria-label={
          unread ? `Notifications, ${unread} unread` : "Notifications"
        }
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          void load();
        }}
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-lg border hover:bg-muted"
      >
        <Bell className="h-4 w-4" />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-popover shadow-lg">
          <p className="border-b px-4 py-2.5 text-sm font-semibold">
            Notifications
          </p>
          <div className="max-h-80 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                No notifications yet.
              </p>
            ) : (
              items.slice(0, 20).map((n) => (
                <button
                  key={n._id}
                  type="button"
                  onClick={() => void markRead(n)}
                  className="block w-full border-b px-4 py-3 text-left last:border-0 hover:bg-muted"
                >
                  <span
                    className={`block text-sm ${n.isRead ? "" : "font-semibold"}`}
                  >
                    {n.title}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {n.message}
                  </span>
                  {n.createdAt && (
                    <span className="mt-0.5 block text-[11px] text-muted-foreground">
                      {new Date(n.createdAt).toLocaleString()}
                    </span>
                  )}
                </button>
              ))
            )}
          </div>
          <Link
            href="/dashboard/user/orders"
            onClick={() => setOpen(false)}
            className="block border-t px-4 py-2.5 text-center text-xs font-medium text-primary hover:bg-muted"
          >
            View your orders
          </Link>
        </div>
      )}
    </div>
  );
}
