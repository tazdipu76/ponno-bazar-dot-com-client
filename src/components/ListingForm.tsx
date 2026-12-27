// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  apiFetch,
  type Category,
  LISTING_CONDITIONS,
  type Listing,
} from "@/lib/api";
import { prepareImageForUpload } from "@/lib/upload-imgbb";

export default function ListingForm({
  initial,
  mode,
}: {
  initial?: Listing;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [title, setTitle] = useState(initial?.title || "");
  const [description, setDescription] = useState(initial?.description || "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId || "");
  const [condition, setCondition] = useState(initial?.condition || "used");
  const [price, setPrice] = useState(initial ? String(initial.price) : "");
  const [location, setLocation] = useState(initial?.location || "");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch<{ categories: Category[] }>("/api/categories?limit=100", {}, false)
      .then((d) => {
        setCategories(d.categories || []);
        if (!categoryId && d.categories?.[0])
          setCategoryId(d.categories[0].name);
      })
      .catch(() => {});
  }, []); // eslint-disable-line

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const form = new FormData();
      form.append("title", title);
      form.append("description", description);
      const cat =
        categories.find((c) => c._id === categoryId) ||
        categories.find((c) => c.name === categoryId);
      form.append("categoryId", cat ? cat.name : categoryId);
      form.append("condition", condition);
      form.append("price", price);
      form.append("location", location);
      for (const f of files)
        form.append("images", await prepareImageForUpload(f));
      if (mode === "create") {
        await apiFetch("/api/listings", { method: "POST", body: form });
        toast.success("Listing created — pending admin approval.");
        router.push("/dashboard/seller/listings");
      } else {
        await apiFetch(`/api/listings/mine/${initial?._id}`, {
          method: "PATCH",
          body: form,
        });
        toast.success(
          "Listing updated. Material changes go back to pending approval.",
        );
        router.push("/dashboard/seller/listings");
      }
      router.refresh();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to save listing",
      );
    } finally {
      setLoading(false);
    }
  };

  const sel =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm";
  return (
    <form
      onSubmit={submit}
      className="space-y-4 rounded-2xl border bg-card p-6"
    >
      <div className="space-y-1.5">
        <Label htmlFor="t">Title</Label>
        <Input
          id="t"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="d">Description</Label>
        <textarea
          id="d"
          required
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full rounded-md border bg-background px-3 py-2 text-sm"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="c">Category</Label>
          <select
            id="c"
            className={sel}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            required
          >
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cond">Condition</Label>
          <select
            id="cond"
            className={sel}
            value={condition}
            onChange={(e) => setCondition(e.target.value)}
          >
            {LISTING_CONDITIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="p">Price (BDT)</Label>
          <Input
            id="p"
            type="number"
            min="1"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="l">Location</Label>
          <Input
            id="l"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Dhaka"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="imgs">
          {mode === "create" ? "Images" : "Add more images (optional)"}
        </Label>
        <Input
          id="imgs"
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => setFiles(Array.from(e.target.files || []))}
        />
      </div>
      <Button type="submit" disabled={loading} className="w-full">
        {loading
          ? "Saving…"
          : mode === "create"
            ? "Create Listing (Pending Approval)"
            : "Save Changes"}
      </Button>
    </form>
  );
}
