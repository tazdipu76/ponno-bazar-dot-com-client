import { getTokenFromClient } from "./getTokenClient";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export const MARKETPLACE_CATEGORIES = [
  "Electronics",
  "Furniture",
  "Vehicles",
  "Books",
  "Fashion",
  "Home Appliances",
] as const;
export const LISTING_CONDITIONS = [
  "new",
  "like-new",
  "used",
  "refurbished",
] as const;
export type Role = "user" | "seller" | "admin";

export interface Category {
  _id: string;
  name: string;
  description?: string;
  image?: string | null;
  isActive?: boolean;
  createdAt?: string;
}
export interface Listing {
  _id: string;
  title: string;
  description: string;
  images: string[];
  price: number;
  categoryId: string;
  categoryName?: string;
  condition: string;
  location: string;
  sellerId: string;
  sellerName?: string;
  status: string;
  isActive?: boolean;
  isFeatured?: boolean;
  views?: number;
  createdAt?: string;
  updatedAt?: string;
}
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
  role?: string;
  sellerStatus?: string | null;
  businessName?: string | null;
  businessDescription?: string | null;
  phone?: string | null;
  address?: string | null;
  isBlocked?: boolean;
  isBanned?: boolean;
  wishlist?: string[];
}
export interface Order {
  _id: string;
  listingId: string;
  listingTitle?: string;
  listingPrice?: number;
  amount: number;
  sellerId: string;
  buyerId: string;
  buyerName?: string;
  buyerEmail?: string;
  shippingAddress?: string;
  status: string;
  paymentStatus: string;
  createdAt?: string;
}
export interface Paginated<T> {
  listings?: T[];
  items?: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type ApiError = Error & { status?: number; retryAfterMs?: number };

// In-flight GET deduplication: concurrent identical GETs (StrictMode double
// effects, multiple components) share one network request.
const inFlightGets = new Map<string, Promise<unknown>>();
// 429 cooldown guard: while the server asks us to back off, new requests
// fail fast locally instead of hammering the API (and burning more quota).
let rateLimitedUntil = 0;

function parseRetryAfterMs(header: string | null): number {
  if (!header) return 1000;
  const secs = Number(header);
  if (Number.isFinite(secs)) return Math.max(1000, secs * 1000);
  const when = Date.parse(header);
  return Number.isFinite(when) ? Math.max(1000, when - Date.now()) : 1000;
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchOnce<T>(
  path: string,
  init: RequestInit,
  withAuth: boolean,
  attempt: number,
): Promise<T> {
  const headers = new Headers(init.headers);
  if (withAuth) {
    const token = await getTokenFromClient();
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  if (
    init.body &&
    typeof init.body === "string" &&
    !headers.has("Content-Type")
  )
    headers.set("Content-Type", "application/json");
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  const data = (await res.json().catch(() => null)) as T & {
    error?: string;
    message?: string;
  };
  if (res.status === 429) {
    const retryAfterMs = parseRetryAfterMs(res.headers.get("retry-after"));
    rateLimitedUntil = Date.now() + retryAfterMs;
    const method = (init.method || "GET").toUpperCase();
    // One bounded retry for idempotent GETs after a short capped wait.
    // Permanent errors (401/403/404) and mutations are never retried.
    if (method === "GET" && attempt === 0) {
      await sleep(Math.min(retryAfterMs, 2500));
      if (Date.now() >= rateLimitedUntil) rateLimitedUntil = 0;
      return fetchOnce<T>(path, init, withAuth, attempt + 1);
    }
    const err = new Error(
      `Too many requests. Please wait ${Math.ceil(retryAfterMs / 1000)}s and try again.`,
    ) as ApiError;
    err.status = 429;
    err.retryAfterMs = retryAfterMs;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(
      data?.error || data?.message || `Request failed (${res.status})`,
    ) as ApiError;
    err.status = res.status;
    throw err;
  }
  return data;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  withAuth = true,
): Promise<T> {
  if (Date.now() < rateLimitedUntil) {
    const waitS = Math.ceil((rateLimitedUntil - Date.now()) / 1000);
    const err = new Error(
      `Too many requests. Please wait ${waitS}s and try again.`,
    ) as ApiError;
    err.status = 429;
    throw err;
  }
  const method = (init.method || "GET").toUpperCase();
  if (method === "GET" && !init.body) {
    const existing = inFlightGets.get(path);
    if (existing) return existing as Promise<T>;
    const p = fetchOnce<T>(path, init, withAuth, 0).finally(() =>
      inFlightGets.delete(path),
    );
    inFlightGets.set(path, p);
    return p;
  }
  return fetchOnce<T>(path, init, withAuth, 0);
}
export const jsonInit = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});
export function dashboardPathForRole(role?: string | null): string {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller" || role === "vendor") return "/dashboard/seller";
  return "/dashboard/user";
}
export const formatBDT = (n: number) =>
  `৳${Number(n || 0).toLocaleString("en-IN")}`;
export const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1472851294608-062f824d29cc?auto=format&fit=crop&w=900&q=80";

export interface AdminOverview {
  totalUsers: number;
  totalSellers: number;
  pendingSellers: number;
  approvedSellers: number;
  totalListings: number;
  totalOrders: number;
  totalRevenue: number;
  monthlyOrders: { _id: string; count: number }[];
  monthlyListings: { _id: string; count: number }[];
  listingStatus: { _id: string; count: number }[];
}
export interface SellerStats {
  totalListings: number;
  activeListings: number;
  pendingListings: number;
  soldListings: number;
  totalOrders: number;
  totalRevenue: number;
  pendingShipments: number;
  recentOrders?: Order[];
}
export interface UserAnalytics {
  totalOrders: number;
  totalSpent: number;
  wishlistCount: number;
  recentOrders: Order[];
  recentReviews: ReviewRecord[];
}
export interface AdminUser {
  _id: string;
  name?: string;
  email?: string;
  role?: string;
  sellerStatus?: string | null;
  businessName?: string | null;
  isBlocked?: boolean;
  isBanned?: boolean;
}
export interface SellerApplication {
  _id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  businessName: string;
  businessDescription: string;
  nidOrDocument?: string | null;
  status: string;
}
export interface PaymentRecord {
  _id: string;
  orderId: string;
  transactionId?: string;
  stripeSessionId?: string;
  amount: number;
  method?: string;
  status: string;
  buyer?: string;
  createdAt?: string;
}
export interface ReviewRecord {
  _id: string;
  reviewerName?: string;
  rating: number;
  comment?: string;
  orderId?: string;
}
export interface OrderDetail {
  order: Order & { _id: string };
  seller?: { name?: string; email?: string } | null;
  review?: ReviewRecord | null;
  payment?: PaymentRecord | null;
  listing?: Listing | null;
}
