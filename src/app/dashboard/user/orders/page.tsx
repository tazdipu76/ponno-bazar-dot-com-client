"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { apiFetch, formatBDT, type Order } from "@/lib/api";

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/dashboard/user/reviews", label: "My Reviews" },
  { href: "/become-seller", label: "Become a Seller" },
  { href: "/profile", label: "Profile Settings" },
];
export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiFetch<{ orders: Order[] }>("/api/orders/my")
      .then((d) => setOrders(d.orders))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  return (
    <DashboardShell title="My Orders" links={links}>
      {loading ? (
        <p>Loading…</p>
      ) : error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          {error}
        </p>
      ) : !orders.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No orders yet.
        </p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o._id}
              href={`/dashboard/user/orders/${o._id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm hover:bg-muted"
            >
              <span>
                <span className="block font-bold">
                  {o.listingTitle || "Listing"}
                </span>
                <span className="text-sm text-muted-foreground">
                  Order #{o._id.slice(-8)} · {formatBDT(o.amount)}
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
    </DashboardShell>
  );
}
