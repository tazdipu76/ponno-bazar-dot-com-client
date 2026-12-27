"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, formatBDT, jsonInit, type Listing } from "@/lib/api";

export default function AdminListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const load = () => {
    const qs = new URLSearchParams({ limit: "50" });
    if (search) qs.set("search", search);
    if (status !== "all") qs.set("status", status);
    apiFetch<{ listings: Listing[] }>(`/api/listings/admin/all?${qs}`)
      .then((d) => setItems(d.listings))
      .catch((e) => toast.error(e.message));
  };
  useEffect(load, [status, search]); // eslint-disable-line
  const patch = async (
    id: string,
    body: Record<string, unknown>,
    msg: string,
  ) => {
    try {
      await apiFetch(`/api/listings/admin/${id}`, jsonInit("PATCH", body));
      toast.success(msg);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const del = async (id: string) => {
    if (!window.confirm("Delete this listing?")) return;
    try {
      await apiFetch(`/api/listings/admin/${id}`, { method: "DELETE" });
      toast.success("Deleted");
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <AdminShell title="Listing Management">
      <div className="flex flex-wrap gap-2">
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title…"
          className="max-w-xs"
        />
        <Button variant="outline" onClick={load}>
          Search
        </Button>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-md border bg-background px-3 text-sm"
        >
          <option value="all">All statuses</option>
          {["pending", "approved", "rejected", "sold", "active"].map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>
      <div className="mt-4 space-y-2">
        {items.map((i) => (
          <article
            key={i._id}
            className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-bold">{i.title}</span>
              <span className="text-sm text-muted-foreground">
                {formatBDT(i.price)} · {i.sellerName} · {i.location}
              </span>
            </span>
            <StatusBadge status={i.status} />
            {i.isFeatured && (
              <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-semibold text-white">
                Featured
              </span>
            )}
            <span className="flex flex-wrap gap-1.5">
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void patch(i._id, { status: "approved" }, "Approved")
                }
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void patch(i._id, { status: "rejected" }, "Rejected")
                }
              >
                Reject
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  void patch(
                    i._id,
                    { isFeatured: !i.isFeatured },
                    "Feature toggled",
                  )
                }
              >
                {i.isFeatured ? "Unfeature" : "Feature"}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => void del(i._id)}
              >
                Delete
              </Button>
            </span>
          </article>
        ))}
      </div>
    </AdminShell>
  );
}
