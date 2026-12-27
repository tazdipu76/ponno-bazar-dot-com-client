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

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  withAuth = true,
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
  if (!res.ok)
    throw new Error(
      data?.error || data?.message || `Request failed (${res.status})`,
    );
  return data;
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
  amount: number;
  method?: string;
  status: string;
  buyer?: string;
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
