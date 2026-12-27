"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { apiFetch, formatBDT, type Order } from "@/lib/api";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases" },
  { href: "/profile", label: "Profile Settings" },
];
export default function PurchasesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  useEffect(() => {
    apiFetch<{ orders: Order[] }>("/api/seller/purchases")
      .then((d) => setOrders(d.orders))
      .catch(() => {});
  }, []);
  return (
    <DashboardShell
      title="My Purchases"
      subtitle="As a seller you can also buy."
      links={links}
    >
      {!orders.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No purchases yet.{" "}
          <Link
            href="/listings"
            className="font-semibold text-primary underline"
          >
            Browse listings
          </Link>
        </p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <Link
              key={o._id}
              href={`/dashboard/user/orders/${o._id}`}
              className="flex items-center justify-between rounded-2xl border bg-card p-4 hover:bg-muted"
            >
              <span>
                <span className="block font-bold">{o.listingTitle}</span>
                <span className="text-sm text-muted-foreground">
                  {formatBDT(o.amount)}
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
