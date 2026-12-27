// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { apiFetch, type ReviewRecord } from "@/lib/api";
export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const load = () =>
    apiFetch<{ reviews: ReviewRecord[] }>("/api/admin/reviews")
      .then((d) => setReviews(d.reviews))
      .catch(() => {});
  useEffect(() => {
    void load();
  }, [load]);
  const del = async (id: string) => {
    try {
      await apiFetch(`/api/admin/reviews/${id}`, { method: "DELETE" });
      toast.success("Review removed");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <AdminShell title="Review Management">
      {!reviews.length ? (
        <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No reviews yet.
        </p>
      ) : (
        <div className="space-y-2">
          {reviews.map((r) => (
            <article
              key={r._id}
              className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4"
            >
              <span>
                <span className="flex gap-1">
                  {[1, 2, 3, 4, 5].slice(0, r.rating).map((n) => (
                    <Star
                      key={n}
                      className="h-4 w-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                  <span className="ml-2 text-sm font-semibold">
                    {r.reviewerName}
                  </span>
                </span>
                {r.comment && (
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {r.comment}
                  </span>
                )}
              </span>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => void del(r._id)}
              >
                Remove
              </Button>
            </article>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
