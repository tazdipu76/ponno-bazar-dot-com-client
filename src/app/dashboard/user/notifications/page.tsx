"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell, { StatCard } from "@/components/DashboardShell";
import { apiFetch, formatBDT } from "@/lib/api";

interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead?: boolean;
  createdAt?: string;
}

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/dashboard/user/reviews", label: "My Reviews" },
  { href: "/dashboard/user/notifications", label: "Notifications" },
  { href: "/become-seller", label: "Become a Seller" },
  { href: "/profile", label: "Profile Settings" },
];

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = () => {
    setLoading(true);
    apiFetch<{ notifications: Notification[]; unread: number }>("/api/notifications")
      .then((d) => {
        setNotifications(d.notifications);
        setError("");
      })
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load notifications"))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    void load();
  }, []);

  const markRead = async (id: string) => {
    try {
      await apiFetch(`/api/notifications/${id}/read`, { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch {
      // Silently fail - mark read is best-effort
    }
  };

  const markAllRead = async () => {
    try {
      await apiFetch("/api/notifications/read-all", { method: "PATCH" });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Silently fail
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <DashboardShell title="Notifications" subtitle="Your recent activity." links={links}>
      {error && (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          {error}
        </div>
      )}
      {loading && notifications.length === 0 && (
        <p className="text-muted-foreground">Loading…</p>
      )}
      {!loading && !error && notifications.length === 0 && (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No notifications yet.
        </p>
      )}
      {!loading && !error && notifications.length > 0 && (
        <>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StatCard label="Unread" value={unreadCount} />
            </div>
            <button
              onClick={() => void markAllRead()}
              disabled={unreadCount === 0}
              className="text-sm font-medium text-primary hover:opacity-90"
            >
              Mark all as read
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {notifications.map((n) => {
              const cardClass = n.isRead ? "bg-muted" : "bg-card border-primary/50";
              const titleClass = n.isRead ? "text-foreground" : "text-primary";
              const fullCardClass = `rounded-xl border p-4 shadow-sm ${cardClass}`;
              return (
                <article
                  key={n._id}
                  className={fullCardClass}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-semibold ${titleClass}`}>{n.title}</p>
                      <p className="text-sm text-muted-foreground">{n.message}</p>
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {n.createdAt ? new Date(n.createdAt).toLocaleDateString() : "—"}
                    </span>
                  </div>
                  {n.link && (
                    <div className="mt-3">
                      <Link
                        href={n.link}
                        onClick={() => void markRead(n._id)}
                        className="inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        Go to order
                      </Link>
                    </div>
                  )}
                  {!n.isRead && (
                    <button
                      key={n._id}
                      type="button"
                      onClick={() => void markRead(n._id)}
                      className="text-xs text-primary hover:opacity-90 mt-1"
                    >
                      Mark as read
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
