"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import DashboardShell, {
  StatCard,
  StatusBadge,
} from "@/components/DashboardShell";
import { apiFetch, formatBDT, type SellerStats } from "@/lib/api";
import { authClient } from "@/lib/auth-client";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/listings/create", label: "Create Listing" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases" },
  { href: "/profile", label: "Profile Settings" },
];
export default function SellerDashboardPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user as
    | { sellerStatus?: string; role?: string }
    | undefined;
  const [stats, setStats] = useState<SellerStats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch<SellerStats>("/api/analytics/seller")
      .then(setStats)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <DashboardShell
      title="Seller Dashboard"
      subtitle="Manage listings, sales and purchases."
      links={links}
    >
      {user?.sellerStatus && user.sellerStatus !== "approved" ? (
        <div className="rounded-2xl border bg-card p-8 text-center">
          <p className="font-bold capitalize">
            Seller application: {user.sellerStatus}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">
            {user.sellerStatus === "rejected"
              ? "Your seller application was rejected. You can submit a new application — it will go through admin review again. Meanwhile you can still browse and buy as a buyer."
              : "Pending sellers cannot create listings yet. You can still browse and buy as a buyer, and check status in Profile."}
          </p>
          <Link
            href="/become-seller"
            className="mt-4 inline-block font-semibold text-primary underline"
          >
            View application
          </Link>
        </div>
      ) : error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          {error}
        </p>
      ) : !stats ? (
        <p>Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard label="Total Listings" value={stats.totalListings} />
            <StatCard
              label="Active"
              value={stats.activeListings}
              hint={`${stats.pendingListings} pending · ${stats.soldListings} sold`}
            />
            <StatCard
              label="Orders Received"
              value={stats.totalOrders}
              hint={`${stats.pendingShipments} awaiting shipment`}
            />
            <StatCard label="Revenue" value={formatBDT(stats.totalRevenue)} />
          </div>
          <h2 className="mt-8 text-lg font-bold">Recent Orders</h2>
          {!stats.recentOrders?.length ? (
            <p className="mt-3 text-muted-foreground">
              No orders received yet.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {stats.recentOrders.map((o) => (
                <article
                  key={o._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4 shadow-sm"
                >
                  <span>
                    <span className="block font-bold">
                      {o.listingTitle || "Listing"}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {o.buyerName || o.buyerId} · {formatBDT(o.amount)} ·{" "}
                      {o.createdAt
                        ? new Date(o.createdAt).toLocaleDateString()
                        : ""}
                    </span>
                  </span>
                  <span className="flex gap-2">
                    <StatusBadge status={o.status} />
                    <StatusBadge status={o.paymentStatus} />
                  </span>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
