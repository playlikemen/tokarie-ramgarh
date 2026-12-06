"use server";

import { headers } from "next/headers";
import { action } from "@/server/action";
import { getClientIpFromHeaders } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { createSellerSubmission } from "@/server/services/sellers";
import { sellerSubmissionSchema } from "@/server/validators/seller-submission";

export const submitSellerApplicationAction = action(
  sellerSubmissionSchema,
  async (input) => {
    const hdrs = await headers();
    const ip = getClientIpFromHeaders(hdrs);
    await enforceRateLimit("sell_with_us.submit", ip, {
      limit: 5,
      windowSeconds: 600,
    });

    const created = await createSellerSubmission(input, ip);
    return {
      submitted: true,
      submissionId: created.id,
      message:
        "Thank you! Our marketplace team reviews every Ramgarh seller application before verification and onboarding.",
    };
  },
);
