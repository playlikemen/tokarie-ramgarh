import "server-only";
import { betterAuth } from "better-auth/minimal";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { env } from "@/env";
import { features } from "@/server/config";
import { db } from "@/server/db/client";
import {
  account,
  rateLimit,
  session,
  user,
  verification,
} from "@/server/db/schema/auth";
import { log } from "@/server/log";
import {
  defaultEmailProvider,
  renderBrandedEmailHtml,
} from "@/server/notifications/email";
import { GUEST_CART_COOKIE, mergeGuestCartToUser } from "@/server/services/cart";
import { createAccountCreatedNotification } from "@/server/services/notifications";

export const auth = betterAuth({
  appName: env.NEXT_PUBLIC_APP_NAME,
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: Array.from(
    new Set([
      env.BETTER_AUTH_URL,
      env.NEXT_PUBLIC_APP_URL,
      "https://tokrie.in",
      "https://www.tokrie.in",
      "https://ramgarh.tokrie.in",
    ]),
  ),
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user,
      session,
      account,
      verification,
      rateLimit,
    },
  }),
  account: {
    accountLinking: {
      enabled: true,
      // Microsoft is excluded: "common"-tenant accounts can carry unverified
      // emails, so auto-linking them would allow account takeover.
      trustedProviders: ["google"],
    },
  },
  socialProviders: {
    ...(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET
      ? {
          google: {
            clientId: env.GOOGLE_CLIENT_ID,
            clientSecret: env.GOOGLE_CLIENT_SECRET,
          },
        }
      : {}),
    ...(env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET
      ? {
          microsoft: {
            clientId: env.MICROSOFT_CLIENT_ID,
            clientSecret: env.MICROSOFT_CLIENT_SECRET,
            tenantId: env.MICROSOFT_TENANT_ID ?? "common",
          },
        }
      : {}),
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    resetPasswordTokenExpiresIn: 3600,
    revokeSessionsOnPasswordReset: true,
    async sendResetPassword({ user: targetUser, url }) {
      if (!features.email) {
        log.warn("auth.reset_password_email_disabled", {
          userId: targetUser.id,
        });
        return;
      }
      const html = renderBrandedEmailHtml({
        title: "Reset your password",
        greeting: `Hello ${targetUser.name},`,
        body: "We received a request to reset your Ramgarh की Tokrie password. This link expires in 1 hour.",
        ctaLabel: "Reset Password",
        ctaUrl: url,
      });
      await defaultEmailProvider.send({
        to: targetUser.email,
        subject: "Reset your Ramgarh की Tokrie password",
        html,
        text: `Reset your Ramgarh की Tokrie password using this link (expires in 1 hour): ${url}`,
      });
      log.info("auth.reset_password_email_dispatched", { userId: targetUser.id });
    },
  },
  user: {
    additionalFields: {
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  rateLimit: {
    enabled: env.NODE_ENV !== "test",
    // In-memory storage is per-isolate on Workers, so counters must be shared via the DB.
    storage: "database",
    window: 60,
    max: 20,
    customRules: {
      // Keyed per IP; mobile carriers share IPs (CGNAT), so keep headroom.
      "/sign-in/email": { window: 60, max: 10 },
      "/request-password-reset": { window: 300, max: 3 },
      "/sign-up/email": { window: 60, max: 10 },
    },
  },
  advanced: {
    cookiePrefix: "tr_auth",
    ipAddress: {
      // Client IP for rate limiting. Cloudflare sets cf-connecting-ip (checked
      // first, can't be spoofed through Cloudflare); x-forwarded-for covers
      // other reverse proxies.
      ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"],
    },
    database: {
      generateId: "uuid",
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (newUser) => {
          try {
            await createAccountCreatedNotification(newUser.id);
          } catch (error) {
            log.warn("auth.welcome_notification_failed", {
              userId: newUser.id,
              error: error instanceof Error ? error.message : String(error),
            });
          }
        },
      },
    },
    session: {
      create: {
        before: async (sess) => {
          const [found] = await db
            .select({ status: user.status })
            .from(user)
            .where(eq(user.id, sess.userId))
            .limit(1);
          if (found?.status === "suspended") {
            return false;
          }
        },
        after: async (sess) => {
          try {
            const { cookies } = await import("next/headers");
            const store = await cookies();
            const guestToken = store.get(GUEST_CART_COOKIE)?.value;
            if (guestToken && guestToken.length >= 16) {
              const merged = await mergeGuestCartToUser(
                sess.userId,
                guestToken,
              );
              if (merged) {
                store.delete(GUEST_CART_COOKIE);
              }
            }
          } catch {
            // Outside HTTP request context (seed/CLI/unit tests) — skip cookie merge
          }
        },
      },
    },
  },
  plugins: [nextCookies()],
});

export type AuthInstance = typeof auth;
