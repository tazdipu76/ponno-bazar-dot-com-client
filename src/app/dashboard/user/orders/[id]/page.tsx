// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { apiFetch, formatBDT, jsonInit, type OrderDetail } from "@/lib/api";

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/profile", label: "Profile Settings" },
];
export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [data, setData] = useState<OrderDetail | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const load = () =>
    apiFetch<OrderDetail>(`/api/orders/my/${id}`)
      .then(setData)
      .catch((e) => toast.error(e.message));
  useEffect(() => {
    void load();
  }, []); // eslint-disable-line
  if (!data)
    return (
      <DashboardShell title="Order Details" links={links}>
        <p>Loading…</p>
      </DashboardShell>
    );
  const o = data.order;
  const deliver = async () => {
    setBusy(true);
    try {
      await apiFetch(`/api/orders/my/${id}/deliver`, { method: "PATCH" });
      toast.success("Marked as delivered — you can now leave a review.");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };
  const review = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiFetch(
        "/api/reviews",
        jsonInit("POST", { orderId: id, rating, comment }),
      );
      toast.success("Review submitted.");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    } finally {
      setBusy(false);
    }
  };
  const downloadReceipt = () => {
    const w = window.open("", "_blank", "width=720,height=900");
    if (!w) {
      toast.error("Please allow pop-ups to download the receipt.");
      return;
    }
    const esc = (s: string) =>
      s.replace(
        /[&<>"']/g,
        (c) =>
          ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;",
          })[c] || c,
      );
    w.document.write(`<!doctype html><html><head><title>Receipt #${esc(String(o._id).slice(-8))}</title>
      <style>body{font-family:system-ui,sans-serif;padding:2rem;color:#111}table{width:100%;border-collapse:collapse}td{padding:.4rem 0;border-bottom:1px solid #eee}td:last-child{text-align:right}</style></head>
      <body><h1>Ponno-Bazar.com — Payment Receipt</h1>
      <p>Order #${esc(String(o._id))}<br/>Date: ${esc(o.createdAt ? new Date(o.createdAt).toLocaleString() : "")}</p>
      <table>
      <tr><td>Item</td><td>${esc(o.listingTitle || "Listing")}</td></tr>
      <tr><td>Amount paid</td><td>${esc(formatBDT(o.amount))}</td></tr>
      <tr><td>Payment status</td><td>${esc(o.paymentStatus)}</td></tr>
      <tr><td>Order status</td><td>${esc(o.status)}</td></tr>
      <tr><td>Seller</td><td>${esc(data.seller?.name || o.sellerId || "")}</td></tr>
      <tr><td>Shipping address</td><td>${esc(o.shippingAddress || "")}</td></tr>
      </table>
      <script>window.onload=()=>window.print()</script></body></html>`);
    w.document.close();
  };
  const timeline = ["pending", "confirmed", "shipped", "delivered"];
  return (
    <DashboardShell title="Order Details" links={links}>
      <div className="rounded-2xl border bg-card p-6">
        <p className="font-bold text-lg">{o.listingTitle || "Listing"}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Order #{String(o._id).slice(-8)} · Seller:{" "}
          {data.seller?.name || o.sellerId}
        </p>
        <p className="mt-3 text-2xl font-extrabold">{formatBDT(o.amount)}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <StatusBadge status={o.status} />
          <StatusBadge status={o.paymentStatus} />
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Shipping: {o.shippingAddress}
        </p>
        <ol className="mt-5 flex flex-wrap gap-2 text-xs">
          {timeline.map((s) => (
            <li
              key={s}
              className={`rounded-full px-3 py-1 font-semibold capitalize ${o.status === s ? "bg-primary text-primary-foreground" : "bg-muted"}`}
            >
              {s}
            </li>
          ))}
        </ol>
        {["confirmed", "shipped"].includes(o.status) &&
          o.paymentStatus === "paid" && (
            <Button
              className="mt-5"
              disabled={busy}
              onClick={() => void deliver()}
            >
              Mark as Delivered
            </Button>
          )}
        {o.status === "delivered" && !data.review && (
          <form onSubmit={review} className="mt-6 space-y-3 border-t pt-5">
            <h3 className="font-bold">Leave a Review</h3>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="h-10 rounded-md border bg-background px-3 text-sm"
              aria-label="Rating"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="How was the item and seller?"
              className="w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
            <Button type="submit" disabled={busy}>
              Submit Review
            </Button>
          </form>
        )}
        {data.review && (
          <p className="mt-5 rounded-xl bg-muted p-4 text-sm">
            Your review: {data.review.rating}★ — {data.review.comment}
          </p>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {o.paymentStatus === "paid" && (
            <Button variant="outline" onClick={downloadReceipt}>
              Download Receipt (PDF)
            </Button>
          )}
          <Button
            variant="outline"
            onClick={() => router.push("/dashboard/user/orders")}
          >
            Back to My Orders
          </Button>
        </div>
      </div>
    </DashboardShell>
  );
}
