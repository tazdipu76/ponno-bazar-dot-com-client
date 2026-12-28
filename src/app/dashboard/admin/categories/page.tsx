// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, type Category, jsonInit } from "@/lib/api";

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => {
    setLoading(true);
    return apiFetch<{ categories: Category[] }>("/api/categories?limit=100")
      .then((d) => {
        setCats(d.categories);
        setError("");
      })
      .catch((e) =>
        setError(e instanceof Error ? e.message : "Failed to load categories"),
      )
      .finally(() => setLoading(false));
  };
  // Mount-only: depending on `load` here looped forever (new fn identity
  // every render -> effect -> setState -> render -> effect...), burning the
  // API rate-limit quota and starving every other admin request.
  useEffect(() => {
    void load();
  }, []);
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch(
        "/api/categories",
        jsonInit("POST", { name, description, image: image || null }),
      );
      toast.success("Category created");
      setName("");
      setDescription("");
      setImage("");
      void load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed");
    }
  };
  const toggle = async (c: Category) => {
    try {
      await apiFetch(
        `/api/categories/${c._id}`,
        jsonInit("PATCH", { isActive: !c.isActive }),
      );
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };
  const [pendingDelete, setPendingDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const del = async () => {
    if (!pendingDelete || deleting) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/categories/${pendingDelete._id}`, {
        method: "DELETE",
      });
      toast.success("Deleted");
      setPendingDelete(null);
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    } finally {
      setDeleting(false);
    }
  };
  return (
    <AdminShell title="Category Management">
      <form
        onSubmit={create}
        className="grid gap-3 rounded-2xl border bg-card p-5 sm:grid-cols-4"
      >
        <div>
          <Label>Name</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Electronics"
          />
        </div>
        <div>
          <Label>Description</Label>
          <Input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <div>
          <Label>Image URL</Label>
          <Input value={image} onChange={(e) => setImage(e.target.value)} />
        </div>
        <Button type="submit" className="self-end">
          Add Category
        </Button>
      </form>
      {error && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-destructive">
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
      )}
      {loading && cats.length === 0 && (
        <p className="mt-4 text-muted-foreground">Loading categories…</p>
      )}
      {!loading && !error && cats.length === 0 && (
        <p className="mt-4 rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground">
          No categories yet.
        </p>
      )}
      <div className="mt-4 space-y-2">
        {cats.map((c) => (
          <article
            key={c._id}
            className="flex items-center justify-between gap-3 rounded-2xl border bg-card p-4"
          >
            <span>
              <span className="font-bold">{c.name}</span>
              <span className="block text-sm text-muted-foreground">
                {c.description} · {c.isActive === false ? "Inactive" : "Active"}
              </span>
            </span>
            <span className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => void toggle(c)}
              >
                {c.isActive === false ? "Activate" : "Deactivate"}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={deleting}
                onClick={() => setPendingDelete(c)}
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
            <AlertDialogTitle>Delete Category?</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete
              {pendingDelete ? ` "${pendingDelete.name}"` : " this category"}?
              This action cannot be undone. Categories with listings cannot be
              deleted.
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
