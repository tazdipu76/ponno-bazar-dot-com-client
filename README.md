# Ponno-Bazar.com — Client

Next.js 16 App Router frontend for the Ponno-Bazar.com community buy & sell marketplace (transformed from PizzaHub, reusing Better Auth + JWT/JWKS architecture).

## Features
- Public: Home, Browse Listings (server search/filter/sort/pagination synced to URL), Listing Details (Buy Now → Stripe, wishlist, reviews), Categories, About, Contact, Login/Register (Buyer/Seller), Become a Seller, 404, 403.
- Buyer (`/dashboard/user`): overview, My Orders + detail (timeline, mark delivered, review), Wishlist, My Reviews, Profile.
- Seller (`/dashboard/seller`): overview analytics, My Listings CRUD (pending approval), Sales (mark shipped), Purchases, profile/business fields. Pending sellers see application status and cannot create listings (backend-enforced).
- Admin (`/dashboard/admin`): analytics overview, users, sellers/applications, listings moderation, categories CRUD, orders/refunds, transactions, reviews.
- Ponno-Bazar Assistant floating widget (`POST /api/ai/chat`).
- Role-aware navbar (profile menu, mobile menu), footer with newsletter UI, toasts, skeletons/empty states, confirmation dialogs.

## Stack
Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Better Auth (MongoDB adapter + JWT plugin), Framer Motion, Biome.

## Auth
Better Auth runs in Next.js. `authClient.token()` JWT is sent as Bearer to Express (`src/lib/api.ts`); server components use `getServerHeaders()` (`src/lib/server-api.ts`). `src/proxy.ts` gates dashboards by role (sellers may also enter buyer area); backend authorization is authoritative.

## Live Site
- Client: TBD (Vercel) — set `NEXT_PUBLIC_API_URL` to the deployed API URL before building.
- Server: TBD (Vercel) — see server README.

## Test Credentials
Create accounts via `/signup` on the live site, or promote via the Admin dashboard:
| Role | How to obtain |
|------|---------------|
| Admin | Create account at `/signup` → promote to `admin` in MongoDB `user` collection, or via Admin → Users → Promote (only admins can access `/dashboard/admin`) |
| User (Buyer) | Create account at `/signup` selecting "Buy" — active immediately |
| Seller | Create account at `/signup` selecting "Sell" (status `pending`) → Admin approves at `/dashboard/admin/sellers` → status becomes `approved` |

## Live Site
- Client: https://ponno-bazar-dot-com-client.vercel.app
- Server: https://ponno-bazar-dot-com-server.vercel.app

## Test Credentials
Create accounts via `/signup` on the live site:
| Role | How to obtain |
|------|---------------|
| Admin | Create account at `/signup` → promote to `admin` in MongoDB `user` collection |
| User (Buyer) | Create account at `/signup` selecting "Buy" — active immediately |
| Seller | Create account at `/signup` selecting "Sell" (status `pending`) → Admin approves at `/dashboard/admin/sellers` |

## Setup
```bash
cp .env.example .env   # BETTER_AUTH_URL, BETTER_AUTH_SECRET, MONGO_URI, DB_NAME, NEXT_PUBLIC_API_URL, optional Google/GitHub
npm install
npm run dev            # http://localhost:3000
npm run lint && npm run build
```
Start the server repo first. Production: set `NEXT_PUBLIC_API_URL` to the deployed API before building.

## Routes
Public: `/`, `/listings`, `/listings/[id]`, `/categories`, `/about`, `/contact`, `/login`, `/signup`, `/become-seller`, `/unauthorized`.
Buyer: `/dashboard/user`, `/dashboard/user/orders[/[id]]`, `/dashboard/user/wishlist`, `/dashboard/user/reviews`.
Seller: `/dashboard/seller`, `/dashboard/seller/listings[/create|/[id]/edit]`, `/dashboard/seller/sales`, `/dashboard/seller/purchases`.
Admin: `/dashboard/admin[/users|sellers|listings|categories|orders|transactions|reviews]`.
Legacy `/menu`, `/dashboard/customer`, `/dashboard/vendor` redirect to the new routes.

## Payments (no webhooks)
Buy Now posts listingId + shipping address to Express, which prices from MongoDB and creates a Stripe Checkout Session. On return, `/payment/success` calls `POST /api/payments/verify`; only backend verification marks orders paid.
