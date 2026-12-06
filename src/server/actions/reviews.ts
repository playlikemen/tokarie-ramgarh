"use server";

import { updateTag } from "next/cache";
import { headers } from "next/headers";
import { action } from "@/server/action";
import { requireUser } from "@/server/auth/guards";
import { getClientIpFromHeaders } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { submitProductReview } from "@/server/services/reviews";
import { createReviewSchema } from "@/server/validators/reviews";

export const submitReviewAction = action(createReviewSchema, async (input) => {
  const hdrs = await headers();
  const user = await requireUser(hdrs);
  const ip = getClientIpFromHeaders(hdrs);
  await enforceRateLimit("reviews.submit", `${user.id}:${ip}`, {
    limit: 5,
    windowSeconds: 300,
  });

  const result = await submitProductReview(user.id, input);
  updateTag("reviews");
  return result;
});
