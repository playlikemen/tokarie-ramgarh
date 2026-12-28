"use server";

import { headers } from "next/headers";
import { db } from "@/server/db/client";
import { newsletterSubscribers } from "@/server/db/schema/content";
import { action } from "@/server/action";
import { getClientIpFromHeaders, hashIp, log } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { newsletterSubscribeSchema } from "@/server/validators/newsletter";

export const subscribeNewsletter = action(
  newsletterSubscribeSchema,
  async (input) => {
    const hdrs = await headers();
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("newsletter.subscribe", ip, {
      limit: 5,
      windowSeconds: 300,
    });

    const normalizedEmail = input.email.toLowerCase();
    const consentIpHash = hashIp(ip);

    await db
      .insert(newsletterSubscribers)
      .values({
        email: normalizedEmail,
        consentIpHash,
      })
      .onConflictDoUpdate({
        target: newsletterSubscribers.email,
        set: {
          unsubscribedAt: null,
          consentIpHash,
        },
      });

    log.info("newsletter.subscribed", { email: normalizedEmail });

    return {
      subscribed: true,
      message: "Subscribed! We will share updates when new makers join Ramgarh की Tokrie.",
    };
  },
);
