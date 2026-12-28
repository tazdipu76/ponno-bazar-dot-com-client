"use client";
import { Heart, MapPin, MessageCircle, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  API_BASE_URL,
  apiFetch,
  FALLBACK_IMAGE,
  formatBDT,
  jsonInit,
  type Listing,
} from "@/lib/api";
import { authClient } from "@/lib/auth-client";

interface Review {
  _id: string;
  reviewerName?: string;
  userName?: string;
  rating: number;
  comment?: string;
}
interface ListingMessage {
  _id: string;
  buyerId: string;
  senderId: string;
  senderRole: "buyer" | "seller";
  body: string;
  createdAt?: string;
}

// Buyer↔seller conversation for this listing (participants only, backend
// enforced; refreshed by polling while the detail page is open).
function ListingMessages({
  listingId,
  currentUserId,
  isOwn,
}: {
  listingId: string;
  currentUserId: string;
  isOwn: boolean;
}) {
  const [thread, setThread] = useState<ListingMessage[]>([]);
  const [threads, setThreads] = useState<ListingMessage[]>([]);
  const [buyerId, setBuyerId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      if (isOwn && !buyerId) {
        const d = await apiFetch<{ threads: ListingMessage[] }>(
          `/api/listings/${listingId}/messages`,
        );
        setThreads(d.threads || []);
        const first = d.threads?.[0];
        if (first) setBuyerId(first.buyerId);
        return;
      }
      const qs = isOwn && buyerId ? `?buyerId=${buyerId}` : "";
      const d = await apiFetch<{ messages: ListingMessage[] }>(
        `/api/listings/${listingId}/messages${qs}`,
      );
      setThread(d.messages || []);
    } catch {
      // Panel is supplementary; failures stay silent here.
    }
  }, [listingId, isOwn, buyerId]);

  useEffect(() => {
    if (!open) return;
    void load();
    const t = setInterval(() => void load(), 15000);
    return () => clearInterval(t);
  }, [open, load]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = draft.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const d = await apiFetch<{ message: ListingMessage }>(
        `/api/listings/${listingId}/messages`,
        jsonInit("POST", { body, buyerId: isOwn ? buyerId : undefined }),
      );
      setThread((prev) => [...prev, d.message]);
      setDraft("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to send message",
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mt-4 rounded-2xl border bg-card p-4 shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 text-sm font-semibold"
        aria-expanded={open}
      >
        <MessageCircle className="h-4 w-4" />
        {isOwn ? "Buyer messages" : "Message the seller"}
      </button>
      {open && (
        <div className="mt-3 space-y-3">
          {isOwn && threads.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {[...new Map(threads.map((t) => [t.buyerId, t])).values()].map(
                (t) => (
                  <button
                    key={t.buyerId}
                    type="button"
                    onClick={() => setBuyerId(t.buyerId)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      buyerId === t.buyerId
                        ? "bg-primary text-primary-foreground"
                        : "hover:bg-muted"
                    }`}
                  >
                    Buyer {t.buyerId.slice(-6)}
                  </button>
                ),
              )}
            </div>
          )}
          <div className="max-h-64 space-y-2 overflow-y-auto">
            {thread.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {isOwn
                  ? "No buyer messages yet."
                  : "No messages yet — say hello to the seller."}
              </p>
            ) : (
              thread.map((m) => (
                <div
                  key={m._id}
                  className={
                    m.senderId === currentUserId ? "flex justify-end" : "flex"
                  }
                >
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap rounded-xl p-3 text-sm ${
                      m.senderId === currentUserId
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {m.body}
                  </p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={send} className="flex gap-2">
            <Input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Write a message…"
              className="min-w-0 flex-1 h-10"
              maxLength={1000}
            />
            <Button
              type="submit"
              disabled={sending || !draft.trim()}
              className="shrink-0"
            >
              {sending ? "Sending…" : "Send"}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ListingDetailClient({
  id,
  initialUser = null,
}: {
  id: string;
  initialUser?: { id?: string; name?: string; role?: string } | null;
}) {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();
  const clientUser = session?.user as
    | { id?: string; role?: string; name?: string }
    | undefined;
  const user = initialUser ?? clientUser;
  const signedIn = Boolean(user);
  const currentUserId = user?.id ? String(user.id) : null;
  const [item, setItem] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [address, setAddress] = useState("");
  const [buying, setBuying] = useState(false);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isWish, setIsWish] = useState(false);

  const loadReviews = useCallback(async () => {
    try {
      const r = await fetch(`${API_BASE_URL}/api/reviews/listing/${id}`);
      const b = await r.json().catch(() => null);
      if (r.ok) setReviews(b?.reviews ?? []);
    } catch {}
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const r = await fetch(`${API_BASE_URL}/api/listings/${id}`);
        const b = await r.json().catch(() => null);
        if (!r.ok) throw new Error(b?.error || "Listing not found");
        if (!cancelled) setItem(b.listing);
      } catch (e) {
        if (!cancelled)
          setError(e instanceof Error ? e.message : "Failed to load listing");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    void loadReviews();
    return () => {
      cancelled = true;
    };
  }, [id, loadReviews]);

  const isOwnProduct = Boolean(
    currentUserId && item?.sellerId && String(item.sellerId) === currentUserId,
  );

  useEffect(() => {
    if (!signedIn || isOwnProduct) return;
    apiFetch<{ wishlist: string[] }>("/api/wishlist")
      .then((b) => setIsWish((b.wishlist || []).includes(id)))
      .catch(() => {});
  }, [id, signedIn, isOwnProduct]);

  const toggleWish = async () => {
    if (isOwnProduct) {
      toast.error("You cannot add your own product to your wishlist.");
      return;
    }
    try {
      const b = await apiFetch<{ isWishlist: boolean }>(`/api/wishlist/${id}`, {
        method: "POST",
      });
      setIsWish(b.isWishlist);
      toast.success(
        b.isWishlist ? "Added to wishlist" : "Removed from wishlist",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed");
    }
  };

  const buyNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signedIn) {
      router.push(`/login?callbackUrl=/listings/${id}`);
      return;
    }
    if (!address.trim()) {
      toast.error("Shipping address is required");
      return;
    }
    setBuying(true);
    try {
      const data = await apiFetch<{ url: string; orderId: string }>(
        "/api/orders",
        jsonInit("POST", { listingId: id, shippingAddress: address }),
      );
      if (data.url) window.location.assign(data.url);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not start checkout",
      );
    } finally {
      setBuying(false);
    }
  };

  if (loading)
    return (
      <div className="mx-auto max-w-5xl px-4 py-16">
        <div className="h-72 animate-pulse rounded-3xl bg-muted" />
        <div className="mt-6 h-8 w-1/2 animate-pulse rounded bg-muted" />
      </div>
    );
  if (error || !item)
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Listing not found</h1>
        <p className="mt-2 text-muted-foreground">
          {error ||
            "This listing may have been removed or is not approved yet."}
        </p>
        <Link
          href="/listings"
          className="mt-4 inline-block font-semibold text-primary underline"
        >
          Browse listings
        </Link>
      </div>
    );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="grid gap-6 sm:gap-10 lg:grid-cols-2">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.images?.[0] || FALLBACK_IMAGE}
            alt={item.title}
            className="aspect-[16/11] w-full rounded-3xl object-cover shadow-lg"
          />
          {item.images?.length > 1 && (
            <div className="mt-3 grid grid-cols-4 gap-3">
              {item.images.slice(1, 5).map((src) => (
                <span key={src}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt=""
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                </span>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">
            {item.categoryName || "General"} · {item.condition}
          </p>
          <h1 className="mt-1 break-words text-fluid-h1 font-extrabold tracking-tight">
            {item.title}
          </h1>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4" /> {item.location} • by{" "}
            {item.sellerName || "Seller"}
            {reviews.length > 0 && (
              <span className="inline-flex items-center gap-1 font-medium text-foreground">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {(
                  reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
                ).toFixed(1)}{" "}
                ({reviews.length} review{reviews.length === 1 ? "" : "s"})
              </span>
            )}
          </p>
          <p className="mt-4 text-3xl font-extrabold text-primary">
            {formatBDT(item.price)}
          </p>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            {item.description}
          </p>
          {signedIn &&
            (isOwnProduct ? (
              <p className="mt-4 text-sm text-muted-foreground">
                This is your listing — you cannot add your own product to your
                wishlist.
              </p>
            ) : (
              <button
                type="button"
                onClick={() => void toggleWish()}
                className="mt-4 inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium hover:bg-muted"
              >
                <Heart
                  className={`h-4 w-4 ${isWish ? "fill-red-500 text-red-500" : ""}`}
                />
                {isWish ? "Saved to wishlist" : "Add to wishlist"}
              </button>
            ))}
          {signedIn && currentUserId && (
            <ListingMessages
              listingId={item._id}
              currentUserId={currentUserId}
              isOwn={isOwnProduct}
            />
          )}
          {signedIn ? (
            <form
              onSubmit={buyNow}
              className="mt-6 space-y-4 rounded-2xl border bg-card p-5 shadow-sm"
            >
              <h2 className="font-bold">Buy this item</h2>
              <div className="space-y-1.5">
                <Label htmlFor="addr">Shipping Address</Label>
                <Input
                  id="addr"
                  required
                  placeholder="House, road, area, city…"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={buying} className="w-full">
                {buying
                  ? "Opening secure checkout…"
                  : "Buy Now — Pay with Stripe"}
              </Button>
              <p className="text-xs text-muted-foreground">
                Price is read from the listing on the server (
                {formatBDT(item.price)}). You will be redirected to Stripe
                Checkout; payment is verified server-side afterwards.
              </p>
            </form>
          ) : isPending ? (
            <div className="mt-6">
              <Button disabled className="w-full sm:w-auto">
                Checking your session…
              </Button>
            </div>
          ) : (
            <div className="mt-6">
              <Button
                className="w-full sm:w-auto"
                onClick={() =>
                  router.push(`/login?callbackUrl=/listings/${id}`)
                }
              >
                Sign in to Buy
              </Button>
            </div>
          )}
        </div>
      </div>
      <section className="mt-14">
        <h2 className="text-2xl font-bold">Reviews ({reviews.length})</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {reviews.length ? (
            reviews.map((r) => (
              <article key={r._id} className="rounded-2xl border bg-card p-4">
                <p className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].slice(0, r.rating).map((n) => (
                    <Star
                      key={n}
                      className="h-4 w-4 fill-amber-400 text-amber-400"
                    />
                  ))}
                  <span className="ml-2 text-sm font-semibold">
                    {r.reviewerName || r.userName || "Buyer"}
                  </span>
                </p>
                {r.comment && (
                  <p className="mt-2 text-sm text-muted-foreground">
                    {r.comment}
                  </p>
                )}
              </article>
            ))
          ) : (
            <p className="text-muted-foreground">
              No reviews yet — reviews appear after delivered orders.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
