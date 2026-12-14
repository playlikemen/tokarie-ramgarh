import "server-only";
import { env } from "@/env";

export const features = {
  onlinePayments: Boolean(
    env.RAZORPAY_KEY_ID &&
      env.RAZORPAY_KEY_SECRET &&
      env.RAZORPAY_WEBHOOK_SECRET &&
      env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
  ),
  email: Boolean(env.RESEND_API_KEY && env.EMAIL_FROM),
  blobStorage: Boolean(env.BLOB_READ_WRITE_TOKEN),
  distributedRateLimit: Boolean(
    env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN,
  ),
  cron: Boolean(env.CRON_SECRET),
  sms: Boolean(env.SMS_PROVIDER && env.SMS_API_KEY),
  whatsapp: Boolean(env.WHATSAPP_PROVIDER && env.WHATSAPP_API_KEY),
  googleOAuth: Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  microsoftOAuth: Boolean(env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET),
} as const;
