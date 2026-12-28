import {
  ArrowRight,
  BadgeCheck,
  CreditCard,
  PackageCheck,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import ListingCard from "@/components/ListingCard";
import Reveal from "@/components/Reveal";
import {
  API_BASE_URL,
  type Category,
  type Listing,
  type Paginated,
} from "@/lib/api";

async function getFeatured(): Promise<Listing[]> {
  try {
    const res = await fetch(
      `${API_BASE_URL}/api/listings?limit=6&sort=views_desc`,
      { next: { revalidate: 60 } },
    );
    if (!res.ok) return [];
    const d = (await res.json()) as Paginated<Listing>;
    return (d.listings || d.items || [])
      .filter((l) => l.isFeatured)
      .concat((d.listings || d.items || []).filter((l) => !l.isFeatured))
      .slice(0, 6);
  } catch {
    return [];
  }
}
async function getCategories(): Promise<Category[]> {
  try {
    const r = await fetch(`${API_BASE_URL}/api/categories?limit=12`, {
      next: { revalidate: 120 },
    });
    if (!r.ok) return [];
    const d = await r.json();
    return d.categories || [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const [featured, categories] = await Promise.all([
    getFeatured(),
    getCategories(),
  ]);
  const steps = [
    {
      icon: UserPlus,
      n: "1",
      t: "Create an account",
      d: "Register as a buyer instantly, or apply to become a seller with your business details.",
    },
    {
      icon: Search,
      n: "2",
      t: "Browse or list a product",
      d: "Search approved listings by category, condition, location and price — or publish your own.",
    },
    {
      icon: CreditCard,
      n: "3",
      t: "Complete a transaction",
      d: "Pay securely with Stripe Checkout. We verify payment server-side before confirming your order.",
    },
    {
      icon: PackageCheck,
      n: "4",
      t: "Receive & review",
      d: "Seller ships, you confirm delivery, then leave a review to help the community.",
    },
  ];
  const features = [
    {
      icon: BadgeCheck,
      t: "Verified Sellers",
      d: "Seller applications with business details and NID/document are reviewed by admins before approval.",
    },
    {
      icon: ShieldCheck,
      t: "Moderated Listings",
      d: "Every listing is admin-approved before it becomes public. Pending items never appear in search.",
    },
    {
      icon: CreditCard,
      t: "Secure Payments",
      d: "Stripe Checkout with backend session verification — we never trust browser redirects alone.",
    },
    {
      icon: Star,
      t: "Community Reviews",
      d: "Only delivered orders can be reviewed, one review per order, so ratings stay trustworthy.",
    },
    {
      icon: Sparkles,
      t: "AI Shopping Assistant",
      d: "Ask for real products in your budget and area. Recommendations come from live approved listings only.",
    },
  ];
  return (
    <div>
      <section className="bg-hero-gradient">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-2 lg:px-8 lg:pb-24 lg:pt-20">
          <Reveal>
            <p className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-sm font-semibold text-primary">
              Community Buy &amp; Sell Marketplace
            </p>
            <h1 className="mt-4 text-fluid-hero font-extrabold tracking-tight">
              Buy &amp; Sell Anything{" "}
              <span className="text-gradient">In Your Community</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Ponno-Bazar.com connects verified local sellers with buyers across
              Bangladesh. Browse moderated listings, pay securely, and trade
              with confidence.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/become-seller"
                className="inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground shadow hover:opacity-90"
              >
                Start Selling <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/listings"
                className="inline-flex items-center rounded-xl border bg-background px-6 py-3 font-semibold hover:bg-muted"
              >
                Explore Listings
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.15}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=1200&q=80"
              alt="Marketplace shopping"
              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-2xl"
            />
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-fluid-h2 font-extrabold tracking-tight">
            Popular Categories
          </h2>
          <p className="mt-2 text-muted-foreground">
            Loaded live from the marketplace.
          </p>
        </Reveal>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {categories.length ? (
            categories.map((c, i) => (
              <Reveal key={c._id} delay={i * 0.05}>
                <Link
                  href={`/listings?categoryId=${c._id}`}
                  className="flex items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  {c.image ? (
                    <span className="h-12 w-12 overflow-hidden rounded-2xl">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    </span>
                  ) : (
                    <span className="bg-brand-gradient flex h-12 w-12 items-center justify-center rounded-2xl text-white font-bold">
                      {c.name[0]}
                    </span>
                  )}
                  <span>
                    <span className="block font-bold">{c.name}</span>
                    <span className="text-sm text-muted-foreground line-clamp-1">
                      {c.description || `Browse ${c.name}`}
                    </span>
                  </span>
                </Link>
              </Reveal>
            ))
          ) : (
            <p className="rounded-2xl border border-dashed bg-card p-8 text-center text-muted-foreground sm:col-span-2 lg:col-span-3">
              Categories will appear here once an admin adds them.
            </p>
          )}
        </div>
      </section>

      <section className="bg-secondary/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Reveal>
              <h2 className="text-fluid-h2 font-extrabold tracking-tight">
                Featured Listings
              </h2>
              <p className="mt-2 text-muted-foreground">
                Approved, live listings from verified sellers. Prices in BDT.
              </p>
            </Reveal>
            <Link
              href="/listings"
              className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
            >
              View all listings <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {featured.length ? (
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featured.map((item, i) => (
                <Reveal key={item._id} delay={i * 0.06}>
                  <ListingCard item={item} />
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed bg-card p-10 text-center text-muted-foreground">
              No featured listings yet. Approved sellers&apos; products will
              appear here —{" "}
              <Link
                href="/become-seller"
                className="font-semibold text-primary underline"
              >
                become the first seller
              </Link>
              .
            </div>
          )}
        </div>
      </section>

      <section className="bg-secondary/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-center text-fluid-h2 font-extrabold tracking-tight">
              How Ponno-Bazar Works
            </h2>
          </Reveal>
          <ol className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal key={s.n} delay={i * 0.08}>
                <li className="h-full rounded-2xl border bg-card p-6 text-center shadow-sm">
                  <s.icon className="mx-auto h-8 w-8 text-primary" />
                  <h3 className="mt-3 font-bold">{s.t}</h3>
                  <p className="mt-2 text-sm text-muted-foreground">{s.d}</p>
                </li>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <Reveal>
          <h2 className="text-center text-fluid-h2 font-extrabold tracking-tight">
            Why Choose Ponno-Bazar.com?
          </h2>
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.t} delay={i * 0.08}>
              <div className="h-full rounded-2xl border bg-card p-6 shadow-sm">
                <f.icon className="h-8 w-8 text-primary" />
                <h3 className="mt-3 text-lg font-bold">{f.t}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {f.d}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-secondary/60">
        <div className="mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <Reveal>
            <h2 className="text-center text-fluid-h2 font-extrabold tracking-tight">
              What Our Community Says
            </h2>
          </Reveal>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              {
                q: "Sold my old books here in two days. The admin approval and Stripe payment made the whole process feel safe.",
                n: "Nusrat J.",
                r: "Seller · Dhaka",
              },
              {
                q: "Found a like-new washing machine near my area at half the shop price — exactly as described by the seller.",
                n: "Tanvir H.",
                r: "Buyer · Chattogram",
              },
              {
                q: "The AI assistant helped me find a used phone within my budget in seconds. Reviews from buyers sealed the deal.",
                n: "Sharmin A.",
                r: "Buyer · Sylhet",
              },
            ].map((t, i) => (
              <Reveal key={t.n} delay={i * 0.08}>
                <figure className="h-full rounded-2xl border bg-card p-6 shadow-sm">
                  <span role="img" aria-label="5 star rating">
                    ★★★★★
                  </span>
                  <blockquote className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    “{t.q}”
                  </blockquote>
                  <figcaption className="mt-4">
                    <span className="block font-bold">{t.n}</span>
                    <span className="block text-xs text-muted-foreground">
                      {t.r}
                    </span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
