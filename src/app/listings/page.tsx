import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import ListingCard from "@/components/ListingCard";
import ListingFilters from "@/components/ListingFilters";
import {
  API_BASE_URL,
  type Category,
  type Listing,
  type Paginated,
} from "@/lib/api";

export const metadata: Metadata = {
  title: "Browse Listings | Ponno-Bazar.com",
  description:
    "Search approved marketplace listings by category, condition, location and price.",
};
interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}
const gp = (v: string | string[] | undefined, f = "") =>
  typeof v === "string" ? v : f;

export default async function ListingsPage({ searchParams }: Props) {
  const raw = await searchParams;
  const params = {
    search: gp(raw.search),
    categoryId: gp(raw.categoryId, "all"),
    location: gp(raw.location),
    sort: gp(raw.sort, "newest"),
    condition: gp(raw.condition, "all"),
    minPrice: gp(raw.minPrice),
    maxPrice: gp(raw.maxPrice),
    page: Math.max(1, Number(gp(raw.page, "1")) || 1),
  };

  let categories: Category[] = [];
  try {
    const r = await fetch(`${API_BASE_URL}/api/categories?limit=100`, {
      next: { revalidate: 60 },
    });
    if (r.ok) categories = (await r.json()).categories || [];
  } catch {}

  const qs = new URLSearchParams({
    page: String(params.page),
    limit: "12",
    sort: params.sort,
  });
  if (params.search.trim()) qs.set("search", params.search.trim());
  if (params.categoryId !== "all") qs.set("categoryId", params.categoryId);
  if (params.location.trim()) qs.set("location", params.location.trim());
  if (params.condition !== "all") qs.set("condition", params.condition);
  if (params.minPrice) qs.set("minPrice", params.minPrice);
  if (params.maxPrice) qs.set("maxPrice", params.maxPrice);

  let data: Paginated<Listing> | null = null;
  let error = "";
  try {
    const res = await fetch(`${API_BASE_URL}/api/listings?${qs}`, {
      cache: "no-store",
    });
    const body = await res.json().catch(() => null);
    if (!res.ok) error = body?.error || "Failed to load listings";
    else data = body;
  } catch (e) {
    error = e instanceof Error ? e.message : "Failed to load listings";
  }

  const items = data?.listings || data?.items || [];
  const hrefFor = (p: number) => {
    const q = new URLSearchParams(qs);
    q.set("page", String(p));
    return `/listings?${q.toString()}`;
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
        Browse Listings
      </h1>
      <p className="mt-2 text-muted-foreground">
        Approved listings only. Search, filter and sort — all on the server.
      </p>
      <ListingFilters
        categories={categories}
        initial={{
          search: params.search,
          categoryId: params.categoryId,
          location: params.location,
          sort: params.sort,
          condition: params.condition,
          minPrice: params.minPrice,
          maxPrice: params.maxPrice,
        }}
      />
      {error ? (
        <div className="mt-8 rounded-2xl border border-destructive/40 bg-destructive/10 p-8 text-center text-destructive">
          {error}{" "}
          <Link href="/listings" className="underline">
            Retry
          </Link>
        </div>
      ) : !items.length ? (
        <div className="mt-8 rounded-2xl border border-dashed bg-card p-12 text-center">
          <p className="font-semibold">No listings match your search</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different keyword, category or price range.
          </p>
        </div>
      ) : (
        <>
          <p className="mt-6 text-sm text-muted-foreground">
            Showing {items.length} of {data?.total} listings
          </p>
          <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((i) => (
              <ListingCard key={i._id} item={i} />
            ))}
          </div>
          {data && data.totalPages > 1 && (
            <div className="mt-10 flex items-center justify-center gap-3">
              {params.page <= 1 ? (
                <span className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm opacity-40">
                  <ChevronLeft className="h-4 w-4" /> Prev
                </span>
              ) : (
                <Link
                  href={hrefFor(params.page - 1)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                >
                  <ChevronLeft className="h-4 w-4" /> Prev
                </Link>
              )}
              <span className="text-sm">
                Page {data.page} of {data.totalPages}
              </span>
              {params.page >= data.totalPages ? (
                <span className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm opacity-40">
                  Next <ChevronRight className="h-4 w-4" />
                </span>
              ) : (
                <Link
                  href={hrefFor(params.page + 1)}
                  className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm hover:bg-muted"
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
