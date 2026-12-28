// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardShell, { StatusBadge } from "@/components/DashboardShell";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiFetch, formatBDT, type Listing } from "@/lib/api";

const links = [
  { href: "/dashboard/seller", label: "Overview" },
  { href: "/dashboard/seller/listings", label: "My Listings" },
  { href: "/dashboard/seller/listings/create", label: "Create Listing" },
  { href: "/dashboard/seller/sales", label: "My Sales" },
  { href: "/dashboard/seller/purchases", label: "My Purchases" },
  { href: "/profile", label: "Profile Settings" },
];
export default function MyListingsPage() {
  const [items, setItems] = useState<Listing[]>([]);
  const [pendingDelete, setPendingDelete] = useState<Listing | null>(null);
  const load = () =>
    apiFetch<{ listings: Listing[] }>("/api/listings/mine")
      .then((d) => setItems(d.listings))
      .catch((e) => toast.error(e.message));
  useEffect(() => {
    void load();
  }, []);
  const toggleFeature = async (i: Listing) => {
    const form = new FormData();
    form.append("isFeatured", String(!i.isFeatured));
    try {
      await apiFetch(`/api/listings/mine/${i._id}`, {
        method: "PATCH",
        body: form,
      });
      toast.success(
        i.isFeatured
          ? "Removed from featured"
          : "Listing promoted — now featured",
      );
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const del = async () => {
    if (!pendingDelete) return;
    try {
      await apiFetch(`/api/listings/mine/${pendingDelete._id}`, {
        method: "DELETE",
      });
      toast.success("Listing deleted");
      setPendingDelete(null);
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Delete failed");
    }
  };
  return (
    <DashboardShell title="My Listings" links={links}>
      <Link
        href="/dashboard/seller/listings/create"
        className="inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
      >
        + Create Listing
      </Link>
      {!items.length ? (
        <p className="mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No listings yet.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {items.map((i) => (
            <article
              key={i._id}
              className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-4"
            >
              {i.images?.[0] ? (
                <span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={i.images[0]}
                    alt=""
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                </span>
              ) : null}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{i.title}</span>
                <span className="text-sm text-muted-foreground">
                  {formatBDT(i.price)} · {i.condition} · {i.views ?? 0} views
                </span>
              </span>
              <StatusBadge status={i.status} />
              <button
                type="button"
                onClick={() => void toggleFeature(i)}
                className="rounded-md border px-2.5 py-1 text-xs font-semibold hover:bg-muted"
              >
                {i.isFeatured ? "Unfeature" : "Promote"}
              </button>
              <Link
                href={`/dashboard/seller/listings/${i._id}/edit`}
                className="rounded-md border px-2.5 py-1 text-xs font-semibold hover:bg-muted"
              >
                Edit
              </Link>
              <button
                type="button"
                onClick={() => setPendingDelete(i)}
                className="rounded-md border border-destructive/40 px-2.5 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10"
              >
                Delete
              </button>
            </article>
          ))}
        </div>
      )}
      <Dialog
        open={!!pendingDelete}
        onOpenChange={(o) => !o && setPendingDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete listing?</DialogTitle>
            <DialogDescription>
              Delete “{pendingDelete?.title}”? Historical orders are preserved.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={() => void del()}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  );
}
