// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import AdminShell from "@/components/AdminShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, type Category, jsonInit } from "@/lib/api";

export default function AdminCategoriesPage() {
  const [cats, setCats] = useState<Category[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const load = () =>
    apiFetch<{ categories: Category[] }>("/api/categories?limit=100")
      .then((d) => setCats(d.categories))
      .catch(() => {});
  useEffect(() => {
    void load();
  }, [load]);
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
  const del = async (c: Category) => {
    try {
      await apiFetch(`/api/categories/${c._id}`, { method: "DELETE" });
      toast.success("Deleted");
      void load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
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
                onClick={() => void del(c)}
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
