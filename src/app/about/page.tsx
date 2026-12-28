import type { Metadata } from "next";
export const metadata: Metadata = { title: "About Us | Ponno-Bazar.com" };
export default function AboutPage() {
  const items: [string, string][] = [
    [
      "Verified sellers",
      "Admin-reviewed applications and NID/document checks.",
    ],
    ["Moderated listings", "Nothing goes public without approval."],
    ["Community trust", "Delivered-order reviews and wishlist for buyers."],
  ];
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-14 sm:px-6">
      <h1 className="text-fluid-h1 font-extrabold">About Ponno-Bazar.com</h1>
      <p className="mt-4 leading-relaxed text-muted-foreground">
        Ponno-Bazar.com is a community buy &amp; sell marketplace for
        Bangladesh. Anyone can create a buyer account to browse approved
        listings, while sellers apply with business details for admin approval
        before publishing products. Payments are processed securely via Stripe
        Checkout with server-side verification, orders move through confirmed →
        shipped → delivered, and buyers can review delivered purchases.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {items.map(([t, d]) => (
          <div key={t} className="rounded-2xl border bg-card p-5">
            <h2 className="font-bold">{t}</h2>
            <p className="mt-2 text-sm text-muted-foreground">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
