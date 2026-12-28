"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import {
  type AdminUser,
  apiFetch,
  jsonInit,
  type SellerApplication,
} from "@/lib/api";

export default function AdminSellersPage() {
  const [apps, setApps] = useState<SellerApplication[]>([]);
  const [sellers, setSellers] = useState<AdminUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sellerStatus, setSellerStatus] = useState("all");
  const load = useCallback(async () => {
    setLoading(true);
    const sellersQs =
      sellerStatus !== "all"
        ? `/api/admin/sellers?limit=50&status=${sellerStatus}`
        : "/api/admin/sellers?limit=50";
    const [a, s] = await Promise.allSettled([
      apiFetch<{ applications: SellerApplication[] }>(
        "/api/seller-applications/admin?status=pending",
      ),
      apiFetch<{ users: AdminUser[] }>(sellersQs),
    ]);
    if (a.status === "fulfilled") setApps(a.value.applications);
    if (s.status === "fulfilled") setSellers(s.value.users);
    const failed = [a, s].find((x) => x.status === "rejected") as
      | PromiseRejectedResult
      | undefined;
    setError(
      failed
        ? failed.reason instanceof Error
          ? failed.reason.message
          : "Failed to load seller data"
        : "",
    );
    setLoading(false);
  }, [sellerStatus]);
  useEffect(() => {
    void load();
  }, [load]);
  const review = async (id: string, status: string) => {
    try {
      await apiFetch(
        `/api/seller-applications/admin/${id}`,
        jsonInit("PATCH", { status }),
      );
      toast.success(`Application ${status}`);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const suspend = async (u: AdminUser) => {
    try {
      await apiFetch(
        `/api/admin/sellers/${u._id}/suspend`,
        jsonInit("PATCH", { isBanned: !u.isBanned }),
      );
      toast.success(u.isBanned ? "Reactivated" : "Suspended");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <AdminShell title="Seller Management">
      {error && (
        <div className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => void load()}
            disabled={loading}
          >
            Retry
          </Button>
        </div>
      )}
      <h2 className="text-lg font-bold">Pending Applications</h2>
      {loading && apps.length === 0 && !error ? (
        <p className="mt-3 text-muted-foreground">Loading…</p>
      ) : !apps.length ? (
        <p className="mt-3 text-muted-foreground">No pending applications.</p>
      ) : (
        <div className="mt-3 space-y-3">
          {apps.map((a) => (
            <article key={a._id} className="rounded-2xl border bg-card p-4">
              <p className="font-bold">
                {a.businessName}{" "}
                <span className="text-sm font-normal text-muted-foreground">
                  ({a.userName} · {a.userEmail})
                </span>
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {a.businessDescription}
              </p>
              {a.nidOrDocument && (
                <a
                  href={a.nidOrDocument}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block text-sm font-semibold text-primary underline"
                >
                  View NID/document
                </a>
              )}
              <div className="mt-3 flex gap-2">
                <Button
                  size="sm"
                  onClick={() => void review(a._id, "approved")}
                >
                  Approve
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => void review(a._id, "rejected")}
                >
                  Reject
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
      <h2 className="mt-10 text-lg font-bold">Seller Accounts</h2>
      <select
        value={sellerStatus}
        onChange={(e) => setSellerStatus(e.target.value)}
        className="mt-3 h-10 rounded-md border bg-background px-3 text-sm"
        aria-label="Filter by seller status"
      >
        <option value="all">All statuses</option>
        <option value="pending">Pending</option>
        <option value="approved">Approved</option>
        <option value="rejected">Rejected</option>
      </select>
      <div className="mt-3 space-y-2">
        {sellers.map((u) => (
          <article
            key={u._id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card p-4"
          >
            <span>
              <span className="block font-bold">
                {u.businessName || u.name}
              </span>
              <span className="text-sm text-muted-foreground">
                {u.email} · {u.sellerStatus || "pending"}
              </span>
            </span>
            <span className="flex flex-wrap gap-2">
              <Link
                href={`/dashboard/admin/listings?sellerId=${u._id}`}
                className="inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
              >
                Listings
              </Link>
              <Link
                href={`/dashboard/admin/orders?sellerId=${u._id}`}
                className="inline-flex items-center rounded-md border px-2.5 py-1.5 text-xs font-semibold hover:bg-muted"
              >
                Sales
              </Link>
              <Button
                size="sm"
                variant="outline"
                onClick={() => void suspend(u)}
              >
                {u.isBanned ? "Reactivate" : "Suspend"}
              </Button>
            </span>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
