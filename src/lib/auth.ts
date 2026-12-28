import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { jwt } from "better-auth/plugins";
import { ObjectId } from "mongodb";
import { databaseName, getMongoClient } from "./mongo";

const client = getMongoClient();
const db = client.db(databaseName());

const githubClientId = process.env.GITHUB_CLIENT_ID;
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET;

// Fields that must never be changed through Better Auth's public update-user
// endpoint (role is assigned on signup by the create hook, subscription and
// moderation fields are managed by Express / MongoDB only).
const PROTECTED_USER_FIELDS = [
  "role",
  "sellerStatus",
  "isBanned",
  "wishlist",
  "isBlocked",
  "subscriptionPlan",
  "subscriptionExpiresAt",
  "lifetimePremium",
  "premiumPurchasedAt",
  "stripeCustomerId",
  "stripePaymentIntentId",
  "stripeCheckoutSessionId",
  "stripeSubscriptionId",
] as const;

function assertPasswordComplexity(password: unknown) {
  if (typeof password !== "string") return;
  if (password.length < 6) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at least 6 characters long.",
    });
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      message:
        "Password must contain at least one uppercase and one lowercase letter.",
    });
  }
}

async function findUserById(userId: string) {
  const filter = ObjectId.isValid(userId)
    ? { $or: [{ _id: new ObjectId(userId) }, { _id: userId }] }
    : { _id: userId };
  return db.collection("user").findOne(filter as never);
}

export const auth = betterAuth({
  database: mongodbAdapter(db, { client }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },

  socialProviders: {
    ...(githubClientId && githubClientSecret
      ? {
          github: {
            clientId: githubClientId,
            clientSecret: githubClientSecret,
          },
        }
      : {}),
    ...(googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        }
      : {}),
  },

  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: true,
      },
      businessName: {
        type: "string",
        required: false,
        input: true,
      },
      businessDescription: { type: "string", required: false, input: true },
      sellerStatus: { type: "string", required: false, input: false },
      isBanned: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      phone: { type: "string", required: false, input: true },
      address: { type: "string", required: false, input: true },
      wishlist: { type: "string[]", required: false, input: false },
      isBlocked: {
        type: "boolean",
        required: false,
        defaultValue: false,
        input: false,
      },
      subscriptionPlan: {
        type: "string",
        required: false,
        defaultValue: "free",
        input: false,
      },
      subscriptionExpiresAt: {
        type: "date",
        required: false,
        input: false,
      },
    },
  },

  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      const body = (ctx.body || {}) as Record<string, unknown>;
      if (ctx.path === "/sign-up/email") {
        assertPasswordComplexity(body.password);
      } else if (
        ctx.path === "/change-password" ||
        ctx.path === "/reset-password" ||
        ctx.path === "/set-password"
      ) {
        assertPasswordComplexity(body.newPassword);
      }
    }),
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          // Public signup: Buy (user) or Sell (seller, pending). Admins promoted in MongoDB.
          const rawRole = (user as { role?: unknown }).role;
          const role =
            rawRole === "seller" || rawRole === "vendor" ? "seller" : "user";
          return {
            data: {
              ...user,
              role,
              sellerStatus: role === "seller" ? "pending" : null,
              isBlocked: false,
            },
          };
        },
      },
      update: {
        before: async (user) => {
          const attempted = PROTECTED_USER_FIELDS.filter(
            (field) => field in user,
          );
          if (attempted.length) {
            throw new APIError("FORBIDDEN", {
              message:
                "Role, subscription, and account status cannot be changed from your profile.",
            });
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const user = await findUserById(String(session.userId));
          if (user?.isBlocked) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked. Please contact support.",
            });
          }
        },
      },
    },
  },

  plugins: [jwt(), nextCookies()],
  // ROOT CAUSE of the admin→user role flip: cookieCache (jwt, 7 days) served
  // a stale session snapshot to the client /get-session endpoint. After an
  // admin promotion in MongoDB, SSR (disableCookieCache) correctly showed
  // "admin", then hydration replaced it with the cached snapshot's "user"
  // for up to 7 days. Cookie cache is therefore DISABLED: every session read
  // (client useSession, proxy, SSR) resolves the user fresh from MongoDB, so
  // role/sellerStatus/blocked state is always authoritative. The JWT plugin
  // above is unaffected — Express verifies JWTs via JWKS and itself reloads
  // the user from MongoDB on every API call.
});
