"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import DashboardShell from "@/components/DashboardShell";
import { apiFetch, type ReviewRecord } from "@/lib/api";

const links = [
  { href: "/dashboard/user", label: "Overview" },
  { href: "/dashboard/user/orders", label: "My Orders" },
  { href: "/dashboard/user/wishlist", label: "Wishlist" },
  { href: "/dashboard/user/reviews", label: "My Reviews" },
  { href: "/profile", label: "Profile Settings" },
];
export default function MyReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  useEffect(() => {
    apiFetch<{ reviews: ReviewRecord[] }>("/api/reviews/my")
      .then((d) => setReviews(d.reviews))
      .catch(() => {});
  }, []);
  return (
    <DashboardShell title="My Reviews" links={links}>
      {!reviews.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No reviews yet. Review delivered orders from My Orders.
        </p>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <article key={r._id} className="rounded-2xl border bg-card p-4">
              <p className="flex gap-1">
                {[1, 2, 3, 4, 5].slice(0, r.rating).map((n) => (
                  <Star
                    key={n}
                    className="h-4 w-4 fill-amber-400 text-amber-400"
                  />
                ))}
              </p>
              {r.comment && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {r.comment}
                </p>
              )}
            </article>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}
