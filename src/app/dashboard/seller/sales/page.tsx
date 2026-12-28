// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { apiFetch, formatBDT, type Order } from "@/lib/api";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases" },
  { href: "/profile", label: "Profile Settings" },
];
export default function SalesPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const load = () =>
    apiFetch<{ orders: Order[] }>("/api/seller/sales")
      .then((d) => setOrders(d.orders))
      .catch((e) => toast.error(e.message));
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ship = async (id: string) => {
    try {
      await apiFetch(`/api/seller/sales/${id}/ship`, { method: "PATCH" });
      toast.success("Marked as shipped");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const deliver = async (id: string) => {
    try {
      await apiFetch(`/api/seller/sales/${id}/deliver`, { method: "PATCH" });
      toast.success("Marked as delivered");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <DashboardShell title="My Sales" links={links}>
      {!orders.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No sales yet.
        </p>
      ) : (
        <div className="space-y-3">
          {orders.map((o) => (
            <article
              key={o._id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4"
            >
              <span>
                <span className="block font-bold">{o.listingTitle}</span>
                <span className="text-sm text-muted-foreground">
                  Buyer: {o.buyerName || o.buyerEmail} · {formatBDT(o.amount)} ·{" "}
                  {o.shippingAddress}
                </span>
              </span>
              <span className="flex items-center gap-2">
                <StatusBadge status={o.status} />
                <StatusBadge status={o.paymentStatus} />
                {o.status === "confirmed" && (
                  <Button size="sm" onClick={() => void ship(o._id)}>
                    Mark Shipped
                  </Button>
                )}
                {o.status === "shipped" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void deliver(o._id)}
                  >
                    Mark Delivered
                  </Button>
                )}
              </span>
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
