// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { Link2, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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

// Client-side mirror of the backend rule: only http(s) URLs without embedded
// credentials are accepted as image sources.
function parseHttpImageUrl(raw: string): URL | null {
  try {
    const u = new URL(raw.trim());
    if (
      (u.protocol !== "http:" && u.protocol !== "https:") ||
      u.username ||
      u.password
    )
      return null;
    return u;
  } catch {
    return null;
  }
}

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
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  // Image source selector: exactly one mode is submitted at a time.
  const [imageMode, setImageMode] = useState<"upload" | "url">("upload");
  const [urlInput, setUrlInput] = useState("");
  const [urlList, setUrlList] = useState<string[]>([]);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [failedUrls, setFailedUrls] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const previewsRef = useRef<string[]>([]);
  previewsRef.current = filePreviews;

  useEffect(
    () => () => {
      for (const p of previewsRef.current) URL.revokeObjectURL(p);
    },
    [],
  );

  const onFilesChange = (list: FileList | null) => {
    const picked = Array.from(list || []).slice(0, 5);
    for (const p of filePreviews) URL.revokeObjectURL(p);
    setFiles(picked);
    setFilePreviews(picked.map((f) => URL.createObjectURL(f)));
  };
  const removeFile = (idx: number) => {
    URL.revokeObjectURL(filePreviews[idx]);
    setFiles((prev) => prev.filter((_, i) => i !== idx));
    setFilePreviews((prev) => prev.filter((_, i) => i !== idx));
  };
  const addUrl = () => {
    const raw = urlInput.trim();
    if (!raw) return;
    if (!parseHttpImageUrl(raw)) {
      setUrlError(
        "Enter a valid http(s) image URL, e.g. https://example.com/photo.jpg",
      );
      return;
    }
    if (urlList.length >= 5) {
      setUrlError("You can add up to 5 image URLs per listing.");
      return;
    }
    if (urlList.includes(raw)) {
      setUrlError("This URL is already added.");
      return;
    }
    setUrlError(null);
    setUrlList((prev) => [...prev, raw]);
    setUrlInput("");
  };
  const removeUrl = (idx: number) =>
    setUrlList((prev) => prev.filter((_, i) => i !== idx));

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
    // Validate the active image source BEFORE any upload/network call, and
    // submit ONLY that source (never both uploaded files and manual URLs).
    let urlsToSubmit: string[] = [];
    if (imageMode === "url") {
      const pending = urlInput.trim();
      if (pending && !urlList.includes(pending)) {
        if (!parseHttpImageUrl(pending)) {
          setUrlError(
            "Enter a valid http(s) image URL, e.g. https://example.com/photo.jpg",
          );
          toast.error(
            "Please enter a valid image URL or switch to Upload Image.",
          );
          return;
        }
        urlsToSubmit = [...urlList, pending];
      } else {
        urlsToSubmit = urlList;
      }
      if (urlsToSubmit.some((u) => !parseHttpImageUrl(u))) {
        setUrlError("One of the image URLs is invalid.");
        toast.error("Please fix the invalid image URL.");
        return;
      }
    }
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
      if (imageMode === "upload") {
        for (const f of files)
          form.append("images", await prepareImageForUpload(f));
      } else {
        for (const u of urlsToSubmit) form.append("imageUrls", u);
      }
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
      className="space-y-4 rounded-2xl border bg-card p-4 sm:p-6"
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
      <div className="space-y-2">
        <Label>
          {mode === "create" ? "Images" : "Add more images (optional)"}
        </Label>
        {/* Segmented source selector — only the active source is submitted */}
        <div
          role="tablist"
          aria-label="Image source"
          className="flex w-full gap-1 rounded-xl border bg-muted p-1 sm:w-auto sm:max-w-md"
        >
          <button
            type="button"
            role="tab"
            aria-selected={imageMode === "upload"}
            onClick={() => setImageMode("upload")}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${
              imageMode === "upload"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Upload className="h-4 w-4 shrink-0" /> Upload Image
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={imageMode === "url"}
            onClick={() => setImageMode("url")}
            className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-4 ${
              imageMode === "url"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Link2 className="h-4 w-4 shrink-0" /> Image URL
          </button>
        </div>

        {imageMode === "upload" ? (
          <div className="space-y-2">
            <Input
              id="imgs"
              type="file"
              accept="image/*"
              multiple
              className="w-full min-w-0"
              onChange={(e) => onFilesChange(e.target.files)}
            />
            <p className="text-xs text-muted-foreground">
              Upload up to 5 images from your device (processed via ImgBB).
            </p>
            {filePreviews.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2">
                {filePreviews.map((src, i) => (
                  <figure
                    key={src}
                    className="relative overflow-hidden rounded-lg border"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Upload preview ${i + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove upload ${i + 1}`}
                      onClick={() => removeFile(i)}
                      className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </figure>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                id="imgUrl"
                type="url"
                inputMode="url"
                placeholder="https://example.com/image.jpg"
                className="w-full min-w-0 flex-1"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  if (urlError) setUrlError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addUrl();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="min-h-11 shrink-0 sm:w-auto"
                onClick={addUrl}
              >
                Add URL
              </Button>
            </div>
            {urlError && (
              <p role="alert" className="text-sm text-destructive">
                {urlError}
              </p>
            )}
            {/* Live preview of the URL currently typed (before adding) */}
            {urlInput.trim() && parseHttpImageUrl(urlInput) && (
              <figure className="overflow-hidden rounded-lg border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={urlInput.trim()}
                  alt="Preview of entered URL"
                  className="aspect-[16/9] w-full object-cover"
                  onError={() =>
                    setUrlError(
                      "Could not load an image from this URL. Check the link and try again.",
                    )
                  }
                  onLoad={() => setUrlError(null)}
                />
              </figure>
            )}
            {urlList.length > 0 && (
              <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2">
                {urlList.map((u, i) => (
                  <figure
                    key={u}
                    className="relative overflow-hidden rounded-lg border"
                  >
                    {failedUrls.has(u) ? (
                      <span className="flex aspect-square items-center justify-center bg-muted p-2 text-center text-xs text-muted-foreground">
                        Image failed to load
                      </span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={u}
                        alt={`URL preview ${i + 1}`}
                        className="aspect-square w-full object-cover"
                        onError={() =>
                          setFailedUrls((prev) => new Set(prev).add(u))
                        }
                      />
                    )}
                    <button
                      type="button"
                      aria-label={`Remove URL image ${i + 1}`}
                      onClick={() => removeUrl(i)}
                      className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full bg-background/90 shadow hover:bg-background"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </figure>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Paste an http(s) image link (up to 5). No upload needed — the URL
              is saved with the listing.
            </p>
          </div>
        )}

        {mode === "edit" && (initial?.images?.length ?? 0) > 0 && (
          <div className="space-y-2">
            <p className="text-sm font-medium">Current images</p>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-2">
              {initial?.images.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={src}
                  src={src}
                  alt={`Current listing item ${i + 1}`}
                  className="aspect-square w-full rounded-lg border object-cover"
                />
              ))}
            </div>
          </div>
        )}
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
