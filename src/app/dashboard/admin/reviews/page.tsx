// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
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
import { apiFetch, type ReviewRecord } from "@/lib/api";
export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => {
    setLoading(true);
    return apiFetch<{ reviews: ReviewRecord[] }>("/api/admin/reviews")
      .then((d) => {
        setReviews(d.reviews);
        setError("");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load reviews"),
      )
      .finally(() => setLoading(false));
  };
  // Mount-only: depending on `load` here looped forever (new fn identity
  // every render -> effect -> setState -> render -> effect...).
  useEffect(() => {
    void load();
  }, []);
  const [pendingRemove, setPendingRemove] = useState<ReviewRecord | null>(null);
  const [removing, setRemoving] = useState(false);
  const del = async () => {
    if (!pendingRemove || removing) return;
    setRemoving(true);
    try {
      await apiFetch(`/api/admin/reviews/${pendingRemove._id}`, {
        method: "DELETE",
      });
      toast.success("Review removed");
      setPendingRemove(null);
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setRemoving(false);
    }
  };
  return (
    <AdminShell title="Review Management">
      {error ? (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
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
      ) : loading && reviews.length === 0 ? (
        <p className="text-muted-foreground">Loading reviews…</p>
      ) : !reviews.length ? (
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
                disabled={removing}
                onClick={() => setPendingRemove(r)}
              >
                Remove
              </Button>
            </article>
          ))}
        </div>
      )}

      <AlertDialog
        open={pendingRemove !== null}
        onOpenChange={(open) => {
          if (!open && !removing) setPendingRemove(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Review?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this review by{" "}
              {pendingRemove?.reviewerName || "the reviewer"}? This action
              cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => void del()} disabled={removing}>
              {removing ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
