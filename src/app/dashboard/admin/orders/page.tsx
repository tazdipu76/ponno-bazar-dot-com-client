"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { apiFetch, formatBDT, type Order } from "@/lib/api";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("all");
  const load = () => {
    const qs = status !== "all" ? `?status=${status}` : "";
    apiFetch<{ orders: Order[] }>(`/api/admin/orders${qs}`)
      .then((d) => setOrders(d.orders))
      .catch((e) => toast.error(e.message));
  };
  useEffect(load, [status]); // eslint-disable-line
  const refund = async (id: string) => {
    try {
      await apiFetch(`/api/admin/orders/${id}/refund`, { method: "PATCH" });
      toast.success("Refund processed");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <AdminShell title="Order Management">
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        className="h-10 rounded-md border bg-background px-3 text-sm"
      >
        <option value="all">All statuses</option>
        {[
          "pending",
          "confirmed",
          "shipped",
          "delivered",
          "cancelled",
          "refunded",
        ].map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <div className="mt-4 space-y-2">
        {orders.map((o) => (
          <article
            key={o._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4"
          >
            <span>
              <span className="block font-bold">
                {o.listingTitle} · #{o._id.slice(-8)}
              </span>
              <span className="text-sm text-muted-foreground">
                Buyer {o.buyerName} · {formatBDT(o.amount)}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <StatusBadge status={o.status} />
              <StatusBadge status={o.paymentStatus} />
              {["confirmed", "shipped"].includes(o.status) && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void refund(o._id)}
                >
                  Refund
                </Button>
              )}
            </span>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
