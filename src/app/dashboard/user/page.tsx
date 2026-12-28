"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell, {
  StatCard,
  StatusBadge,
} from "@/components/DashboardShell";
import { apiFetch, formatBDT, type UserAnalytics } from "@/lib/api";

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/dashboard/user/reviews", label: "My Reviews" },
  { href: "/dashboard/user/notifications", label: "Notifications" },
  { href: "/become-seller", label: "Become a Seller" },
  { href: "/profile", label: "Profile Settings" },
];

export default function UserDashboardPage() {
  const [data, setData] = useState<UserAnalytics | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch<UserAnalytics>("/api/analytics/user")
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <DashboardShell
      title="Buyer Dashboard"
      subtitle="Your Ponno-Bazar activity."
      links={links}
    >
      {error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          {error}
        </p>
      ) : !data ? (
        <p className="text-muted-foreground">Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard label="Total Orders" value={data.totalOrders} />
            <StatCard label="Total Spent" value={formatBDT(data.totalSpent)} />
            <StatCard label="Wishlist Items" value={data.wishlistCount} />
          </div>
          <h2 className="mt-8 text-lg font-bold">Recent Orders</h2>
          {!data.recentOrders?.length ? (
            <p className="mt-3 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
              No orders yet.{" "}
              <Link
                href="/listings"
                className="font-semibold text-primary underline"
              >
                Browse listings
              </Link>
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {data.recentOrders.map((o) => (
                <Link
                  key={o._id}
                  href={`/dashboard/user/orders/${o._id}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm hover:bg-muted"
                >
                  <span>
                    <span className="block font-bold">
                      {o.listingTitle || "Listing"}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {formatBDT(o.amount)} ·{" "}
                      {o.createdAt
                        ? new Date(o.createdAt).toLocaleDateString()
                        : ""}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.paymentStatus} />
                  </span>
                </Link>
              ))}
            </div>
          )}
          <h2 className="mt-8 text-lg font-bold">Recent Reviews</h2>
          {!data.recentReviews?.length ? (
            <p className="mt-3 text-muted-foreground">
              No reviews submitted yet.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {data.recentReviews.map((r) => (
                <article
                  key={r._id}
                  className="rounded-2xl border bg-card p-4 shadow-sm"
                >
                  <p className="font-bold">
                    {"★".repeat(r.rating)}
                    <span className="text-muted-foreground">
                      {"☆".repeat(Math.max(0, 5 - r.rating))}
                    </span>
                  </p>
                  {r.comment && <p className="mt-1 text-sm">{r.comment}</p>}
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
