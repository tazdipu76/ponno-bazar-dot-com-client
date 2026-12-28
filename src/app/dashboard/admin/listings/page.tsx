"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { StatusBadge } from "@/components/DashboardShell";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, formatBDT, jsonInit, type Listing } from "@/lib/api";

export default function AdminListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sellerFilter, setSellerFilter] = useState("");
  // Deep-link from Admin Sellers ("Listings" drill-down): ?sellerId=...
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("sellerId");
    if (v) setSellerFilter(v);
  }, []);
  // Debounce search input: one request per pause, not one per keystroke.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);
  const load = () => {
    const qs = new URLSearchParams({ limit: "50" });
    if (debouncedSearch) qs.set("search", debouncedSearch);
    if (status !== "all") qs.set("status", status);
    if (sellerFilter) qs.set("sellerId", sellerFilter);
    setLoading(true);
    apiFetch<{ listings: Listing[] }>(`/api/listings/admin/all?${qs}`)
      .then((d) => {
        setItems(d.listings);
        setError("");
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : "Failed to load listings");
        toast.error(e.message);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, [status, debouncedSearch, sellerFilter]); // eslint-disable-line
  const patch = async (
    id: string,
    body: Record<string, unknown>,
    msg: string,
  ) => {
    setBusyId(id);
    try {
      const data = await apiFetch<{ listing?: Listing }>(
        `/api/listings/admin/${id}`,
        jsonInit("PATCH", body),
      );
      toast.success(msg);
      // Update immediately from the authoritative backend listing (fallback:
      // merge the requested fields) so the badge/button reflect real status
      // without a reload. When a status filter is active, refetch instead.
      if (status === "all") {
        setItems((prev) =>
          prev.map((i) =>
            i._id === id ? { ...i, ...body, ...(data.listing ?? {}) } : i,
          ),
        );
      } else {
        load();
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusyId(null);
    }
  };
  // ShadCN AlertDialog confirm flow: the Delete button only selects the
  // listing; the actual DELETE runs from the dialog's action button.
  // Duplicate submissions are blocked while `deleting`; on failure the
  // dialog stays open so the admin can retry or cancel.
  const del = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/listings/admin/${pendingDelete._id}`, {
        method: "DELETE",
      });
      toast.success("Deleted");
      setPendingDelete(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setDeleting(false);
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
        <Button variant="outline" onClick={() => setDebouncedSearch(search)}>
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
      {sellerFilter && (
        <div className="mt-3 flex items-center gap-2 text-sm">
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
        </div>
      )}
      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
          <span className="flex-1">{error}</span>
          <Button size="sm" variant="outline" onClick={load} disabled={loading}>
            Retry
          </Button>
        </div>
      )}
      {loading && items.length === 0 && (
        <p className="mt-4 text-muted-foreground">Loading listings…</p>
      )}
      {!loading && !error && items.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No listings found.
        </p>
      )}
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
              {(i.status === "pending" || i.status === "rejected") && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === i._id}
                  onClick={() =>
                    void patch(i._id, { status: "approved" }, "Approved")
                  }
                >
                  {busyId === i._id ? "Saving…" : "Approve"}
                </Button>
              )}
              {i.status !== "rejected" && i.status !== "sold" && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busyId === i._id}
                  onClick={() =>
                    void patch(i._id, { status: "rejected" }, "Rejected")
                  }
                >
                  Reject
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={busyId === i._id}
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
                disabled={busyId === i._id || deleting}
                onClick={() => setPendingDelete(i)}
              >
                Delete
              </Button>
            </span>
          </article>
        ))}
      </div>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Listing?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete
              {pendingDelete ? ` "${pendingDelete.title}"` : " this listing"}?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void del()} disabled={deleting}>
              {deleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
