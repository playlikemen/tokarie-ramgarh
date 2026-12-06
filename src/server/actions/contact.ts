"use server";

import { headers } from "next/headers";
import { action } from "@/server/action";
import { getClientIpFromHeaders } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { submitContactMessage } from "@/server/services/content";
import { contactFormSchema } from "@/server/validators/contact";

export const submitContactAction = action(contactFormSchema, async (input) => {
  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  await enforceRateLimit("contact.submit", ip, {
    limit: 5,
    windowSeconds: 600,
  });

  const res = await submitContactMessage(input, ip);
  return {
    submitted: true,
    deliveredInApp: res.deliveredInApp,
    emailConfigured: res.emailConfigured,
    message: res.deliveredInApp
      ? "Message received by our marketplace support desk."
      : "Message recorded. Staff email alerts are currently offline; please follow up via our support contact details if urgent.",
  };
});
