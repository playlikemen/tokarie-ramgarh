import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

const emptyToUndefined = (val: unknown) =>
  typeof val === "string" && val.trim() === "" ? undefined : val;

const optionalNonEmpty = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional(),
);

const optionalUrl = z.preprocess(
  emptyToUndefined,
  z.string().url().optional(),
);

const optionalEmail = z.preprocess(
  emptyToUndefined,
  z.string().email().optional(),
);

export const env = createEnv({
  server: {
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    DATABASE_URL: z.string().min(1),
    DATABASE_URL_UNPOOLED: optionalNonEmpty,
    TEST_DATABASE_URL: optionalNonEmpty,

    BETTER_AUTH_SECRET: z.string().min(16),
    BETTER_AUTH_URL: z.preprocess(
      emptyToUndefined,
      z.string().url().default("http://localhost:3000"),
    ),

    RAZORPAY_KEY_ID: optionalNonEmpty,
    RAZORPAY_KEY_SECRET: optionalNonEmpty,
    RAZORPAY_WEBHOOK_SECRET: optionalNonEmpty,

    RESEND_API_KEY: optionalNonEmpty,
    EMAIL_FROM: optionalNonEmpty,

    BLOB_READ_WRITE_TOKEN: optionalNonEmpty,

    UPSTASH_REDIS_REST_URL: optionalUrl,
    UPSTASH_REDIS_REST_TOKEN: optionalNonEmpty,

    CRON_SECRET: optionalNonEmpty,

    SMS_PROVIDER: optionalNonEmpty,
    SMS_API_KEY: optionalNonEmpty,
    WHATSAPP_PROVIDER: optionalNonEmpty,
    WHATSAPP_API_KEY: optionalNonEmpty,

    GOOGLE_CLIENT_ID: optionalNonEmpty,
    GOOGLE_CLIENT_SECRET: optionalNonEmpty,
    MICROSOFT_CLIENT_ID: optionalNonEmpty,
    MICROSOFT_CLIENT_SECRET: optionalNonEmpty,
    MICROSOFT_TENANT_ID: optionalNonEmpty,

    SEED_ADMIN_EMAIL: optionalEmail,
    SEED_ADMIN_PASSWORD: optionalNonEmpty,
  },
  client: {
    NEXT_PUBLIC_APP_URL: z.preprocess(
      emptyToUndefined,
      z.string().url().default("http://localhost:3000"),
    ),
    NEXT_PUBLIC_APP_NAME: z.preprocess(
      emptyToUndefined,
      z.string().min(1).default("Ramgarh की Tokrie"),
    ),
    NEXT_PUBLIC_RAZORPAY_KEY_ID: optionalNonEmpty,
    NEXT_PUBLIC_SHOW_DEMO_BADGES: optionalNonEmpty,
  },
  experimental__runtimeEnv: {
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
    NEXT_PUBLIC_RAZORPAY_KEY_ID: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
    NEXT_PUBLIC_SHOW_DEMO_BADGES: process.env.NEXT_PUBLIC_SHOW_DEMO_BADGES,
  },
  skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
  emptyStringAsUndefined: true,
});
