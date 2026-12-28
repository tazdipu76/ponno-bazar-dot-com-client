"use client";
import { useEffect, useState } from "react";
import AdminShell from "@/components/AdminShell";
import { StatCard } from "@/components/DashboardShell";
import SimpleBarChart from "@/components/SimpleBarChart";
import { Button } from "@/components/ui/button";
import { type AdminOverview, apiFetch, formatBDT } from "@/lib/api";

export default function AdminOverviewPage() {
  const [ov, setOv] = useState<AdminOverview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    apiFetch<AdminOverview>("/api/analytics/admin")
      .then((d) => {
        setOv(d);
        setError("");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load overview"),
      )
      .finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line
  return (
    <AdminShell title="Overview">
      {error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            Retry
          </Button>
        </div>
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
