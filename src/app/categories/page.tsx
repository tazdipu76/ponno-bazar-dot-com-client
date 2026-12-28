import type { Metadata } from "next";
import Link from "next/link";
import { API_BASE_URL, type Category } from "@/lib/api";
export const metadata: Metadata = { title: "Categories | Ponno-Bazar.com" };
export default async function CategoriesPage() {
  let cats: Category[] = [];
  try {
    const r = await fetch(`${API_BASE_URL}/api/categories?limit=100`, {
      next: { revalidate: 60 },
    });
    if (r.ok) cats = (await r.json()).categories || [];
  } catch {}
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <h1 className="text-fluid-h1 font-extrabold">Categories</h1>
      <p className="mt-2 text-muted-foreground">Browse listings by category.</p>
      {cats.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {cats.map((c) => (
            <Link
              key={c._id}
              href={`/listings?categoryId=${c._id}`}
              className="overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:shadow-md"
            >
              {c.image ? (
                <span className="block aspect-[16/8]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.image}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                </span>
              ) : null}
              <div className="p-5">
                <h2 className="text-lg font-bold">{c.name}</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {c.description || "Explore listings in this category."}
                </p>
                <span className="mt-3 inline-block font-semibold text-primary">
                  View listings →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="mt-8 rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">
          No categories yet. An admin can add categories from the admin
          dashboard.
        </p>
      )}
    </div>
  );
}
