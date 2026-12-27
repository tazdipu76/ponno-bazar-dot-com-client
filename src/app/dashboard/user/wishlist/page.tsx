"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import DashboardShell from "@/components/DashboardShell";
import ListingCard from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { apiFetch, type Listing } from "@/lib/api";

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/dashboard/user/reviews", label: "My Reviews" },
  { href: "/profile", label: "Profile Settings" },
];
export default function WishlistPage() {
  const [items, setItems] = useState<Listing[]>([]);
  useEffect(() => {
    apiFetch<{ listings: Listing[] }>("/api/wishlist")
      .then((d) => setItems(d.listings))
      .catch(() => {});
  }, []);
  const remove = async (id: string) => {
    try {
      await apiFetch(`/api/wishlist/${id}`, { method: "POST" });
      setItems((p) => p.filter((i) => i._id !== id));
      toast.success("Removed from wishlist");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <DashboardShell title="Wishlist" links={links}>
      {!items.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          Your wishlist is empty. Tap the heart on any listing to save it here.
        </p>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2">
          {items.map((i) => (
            <div key={i._id}>
              <ListingCard item={i} />
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => void remove(i._id)}
              >
                Remove
              </Button>
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
