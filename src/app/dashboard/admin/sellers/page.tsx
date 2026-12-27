"use client";
import { useEffect, useState } from "react";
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
  const load = () => {
    apiFetch<{ applications: SellerApplication[] }>(
      "/api/seller-applications/admin?status=pending",
    )
      .then((d) => setApps(d.applications))
      .catch(() => {});
    apiFetch<{ users: AdminUser[] }>("/api/admin/sellers?limit=50")
      .then((d) => setSellers(d.users))
      .catch(() => {});
  };
  useEffect(load, []);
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
      <h2 className="text-lg font-bold">Pending Applications</h2>
      {!apps.length ? (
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
            <Button size="sm" variant="outline" onClick={() => void suspend(u)}>
              {u.isBanned ? "Reactivate" : "Suspend"}
            </Button>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
