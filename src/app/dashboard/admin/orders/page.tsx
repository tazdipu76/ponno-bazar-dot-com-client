"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, formatBDT, type Order } from "@/lib/api";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [status, setStatus] = useState("all");
  const [paymentStatus, setPaymentStatus] = useState("all");
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [sellerFilter, setSellerFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("sellerId");
    if (v) setSellerFilter(v);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const load = () => {
    const qs = new URLSearchParams();
    if (status !== "all") qs.set("status", status);
    if (paymentStatus !== "all") qs.set("paymentStatus", paymentStatus);
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (sellerFilter) qs.set("sellerId", sellerFilter);
    if (from) qs.set("from", from);
    if (to) qs.set("to", to);
    setLoading(true);
    apiFetch<{ orders: Order[] }>(`/api/admin/orders?${qs}`)
      .then((d) => {
        setOrders(d.orders);
        setError("");
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load orders");
        toast.error(e.message);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, [
    status,
    paymentStatus,
    debouncedSearch,
    from,
    to,
    sellerFilter,
  ]); // eslint-disable-line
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
      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search order ID, buyer email, or title…"
          className="max-w-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
          aria-label="Order status"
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
        <select
          value={paymentStatus}
          onChange={(e) => setPaymentStatus(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
          aria-label="Payment status"
        >
          <option value="all">All payments</option>
          {["unpaid", "paid", "failed", "refunded"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <Input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="w-auto"
          aria-label="From date"
        />
        <Input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="w-auto"
          aria-label="To date"
        />
        {sellerFilter && (
          <span className="flex items-center gap-2 text-sm">
            <span className="rounded-full bg-muted px-3 py-1 font-medium">
              Seller: {sellerFilter.slice(-8)}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setSellerFilter("")}
            >
              Clear
            </Button>
          </span>
        )}
      </div>
      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            Retry
          </Button>
        </div>
      )}
      {loading && orders.length === 0 && (
        <p className="mt-4 text-muted-foreground">Loading orders…</p>
      )}
      {!loading && !error && orders.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No orders found.
        </p>
      )}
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
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  setExpandedId(expandedId === o._id ? null : o._id)
                }
              >
                {expandedId === o._id ? "Hide" : "Details"}
              </Button>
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
            {expandedId === o._id && (
              <div className="w-full border-t pt-3 text-sm text-muted-foreground">
                <p>Order ID: {o._id}</p>
                <p>Listing ID: {o.listingId}</p>
                <p>
                  Buyer: {o.buyerName || o.buyerId} ({o.buyerEmail || "—"})
                </p>
                <p>Seller ID: {o.sellerId}</p>
                <p>Shipping: {o.shippingAddress || "—"}</p>
                <p>
                  Placed:{" "}
                  {o.createdAt ? new Date(o.createdAt).toLocaleString() : "—"}
                </p>
              </div>
            )}
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
