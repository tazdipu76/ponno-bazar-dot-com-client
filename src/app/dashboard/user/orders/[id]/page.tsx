// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { apiFetch, formatBDT, jsonInit, type OrderDetail } from "@/lib/api";
import { buildReceiptPdf } from "@/lib/receiptPdf";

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
  const [receiptBusy, setReceiptBusy] = useState(false);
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
  const downloadReceipt = async () => {
    if (receiptBusy) return;
    setReceiptBusy(true);
    try {
      // Re-fetch through the authenticated, buyer-ownership-checked
      // endpoint so the receipt always reflects the stored payment.
      const fresh = await apiFetch<OrderDetail>(`/api/orders/my/${id}`);
      const fo = fresh.order;
      if (!fo || fo.paymentStatus !== "paid") {
        toast.error("A receipt is available only for paid orders.");
        return;
      }
      const pay = fresh.payment;
      const blob = buildReceiptPdf([
        { label: "Order", value: String(fo._id) },
        {
          label: "Date",
          value: fo.createdAt
            ? new Date(fo.createdAt).toLocaleString()
            : pay?.createdAt
              ? new Date(pay.createdAt).toLocaleString()
              : "",
        },
        { label: "Item", value: fo.listingTitle || "Listing" },
        { label: "Amount paid", value: formatBDT(pay?.amount ?? fo.amount) },
        { label: "Payment status", value: fo.paymentStatus },
        ...(pay?.transactionId || pay?.stripeSessionId
          ? [
              {
                label: "Transaction ID",
                value: String(pay.transactionId || pay.stripeSessionId),
              },
            ]
          : []),
        ...(pay?.method
          ? [{ label: "Payment method", value: String(pay.method) }]
          : []),
        { label: "Order status", value: fo.status },
        {
          label: "Seller",
          value: fresh.seller?.name || fo.sellerId || "",
        },
        { label: "Shipping address", value: fo.shippingAddress || "" },
      ]);
      if (!blob.size || !blob.type.includes("pdf")) {
        throw new Error("Could not generate the receipt. Please try again.");
      }
      // Direct Blob download - no popup window, so popup blockers
      // cannot interfere.
      const url = URL.createObjectURL(blob);
      try {
        const a = document.createElement("a");
        a.href = url;
        a.download = `ponno-bazar-payment-receipt-${String(fo._id).slice(-8)}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } finally {
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      toast.success("Receipt downloaded.");
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : "Could not download the receipt. Please try again.",
      );
    } finally {
      setReceiptBusy(false);
    }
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
            <Button
              variant="outline"
              disabled={receiptBusy}
              onClick={() => void downloadReceipt()}
            >
              {receiptBusy ? "Preparing Receipt…" : "Download Receipt (PDF)"}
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
