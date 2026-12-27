"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { StatCard } from "@/components/DashboardShell";
import SimpleBarChart from "@/components/SimpleBarChart";
import { type AdminOverview, apiFetch, formatBDT } from "@/lib/api";

export default function AdminOverviewPage() {
  const [ov, setOv] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    apiFetch<AdminOverview>("/api/analytics/admin")
      .then(setOv)
      .catch((e) => setError(e.message));
  }, []);
  return (
    <AdminShell title="Overview">
      {error ? (
        <p className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          {error}
        </p>
      ) : !ov ? (
        <p>Loading…</p>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Users"
              value={ov.totalUsers}
              hint={`${ov.totalSellers} sellers`}
            />
            <StatCard
              label="Pending Sellers"
              value={ov.pendingSellers}
              hint={`${ov.approvedSellers} approved`}
            />
            <StatCard label="Total Listings" value={ov.totalListings} />
            <StatCard label="Total Orders" value={ov.totalOrders} />
            <StatCard
              label="Total Revenue"
              value={formatBDT(ov.totalRevenue)}
              hint="Paid orders (BDT)"
            />
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <SimpleBarChart
              title="Monthly Orders"
              data={(ov.monthlyOrders || []).map((m) => ({
                label: m._id,
                value: m.count,
              }))}
            />
            <SimpleBarChart
              title="Monthly Listings"
              data={(ov.monthlyListings || []).map((m) => ({
                label: m._id,
                value: m.count,
              }))}
            />
          </div>
          <h2 className="mt-8 text-lg font-bold">
            Listing Status Distribution
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {(ov.listingStatus || []).map((s) => (
              <StatCard key={s._id} label={s._id} value={s.count} />
            ))}
          </div>
        </>
      )}
    </AdminShell>
  );
}
