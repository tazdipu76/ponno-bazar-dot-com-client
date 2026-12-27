// biome-ignore-all lint/correctness/useExhaustiveDependencies: intentional mount-only data loads
"use client";
import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { type Category, LISTING_CONDITIONS } from "@/lib/api";

export default function ListingFilters({
  categories,
  initial,
}: {
  categories: Category[];
  initial: Record<string, string>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState(initial.search || "");
  const [categoryId, setCategoryId] = useState(initial.categoryId || "all");
  const [location, setLocation] = useState(initial.location || "");
  const [sort, setSort] = useState(initial.sort || "newest");
  const [condition, setCondition] = useState(initial.condition || "all");
  const [minPrice, setMinPrice] = useState(initial.minPrice || "");
  const [maxPrice, setMaxPrice] = useState(initial.maxPrice || "");
  const push = (n: Record<string, string>) => {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(n))
      if (v && v !== "all" && !(k === "sort" && v === "newest")) qs.set(k, v);
    startTransition(() =>
      router.replace(qs.toString() ? `/listings?${qs}` : "/listings", {
        scroll: false,
      }),
    );
  };
  const cur = () => ({
    search: search.trim(),
    categoryId,
    location: location.trim(),
    sort,
    condition,
    minPrice,
    maxPrice,
  });
  useEffect(() => {
    if (
      search === (initial.search || "") &&
      location === (initial.location || "")
    )
      return;
    const t = setTimeout(() => push(cur()), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, location, cur, initial.location, initial.search, push]);
  const sel = "h-10 rounded-lg border bg-background px-3 text-sm w-full";
  return (
    <div
      className={`mt-6 grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-4 ${isPending ? "opacity-70" : ""}`}
    >
      <label className="relative block">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search title or description…"
          className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm"
        />
      </label>
      <select
        value={categoryId}
        onChange={(e) => {
          setCategoryId(e.target.value);
          push({ ...cur(), categoryId: e.target.value });
        }}
        className={sel}
      >
        <option value="all">All Categories</option>
        {categories.map((c) => (
          <option key={c._id} value={c._id}>
            {c.name}
          </option>
        ))}
      </select>
      <select
        value={condition}
        onChange={(e) => {
          setCondition(e.target.value);
          push({ ...cur(), condition: e.target.value });
        }}
        className={sel}
      >
        <option value="all">Any Condition</option>
        {LISTING_CONDITIONS.map((c) => (
          <option key={c} value={c}>
            {c}
          </option>
        ))}
      </select>
      <select
        value={sort}
        onChange={(e) => {
          setSort(e.target.value);
          push({ ...cur(), sort: e.target.value });
        }}
        className={sel}
      >
        <option value="newest">Newest first</option>
        <option value="price_asc">Price low → high</option>
        <option value="price_desc">Price high → low</option>
        <option value="views_desc">Most popular</option>
      </select>
      <input
        value={location}
        onChange={(e) => setLocation(e.target.value)}
        placeholder="Location (e.g. Dhaka)"
        className={sel}
      />
      <input
        value={minPrice}
        onChange={(e) => setMinPrice(e.target.value)}
        onBlur={() => push(cur())}
        placeholder="Min price (BDT)"
        type="number"
        className={sel}
      />
      <input
        value={maxPrice}
        onChange={(e) => setMaxPrice(e.target.value)}
        onBlur={() => push(cur())}
        placeholder="Max price (BDT)"
        type="number"
        className={sel}
      />
      <button
        type="button"
        onClick={() => push(cur())}
        className="h-10 rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
      >
        Apply Filters
      </button>
    </div>
  );
}
