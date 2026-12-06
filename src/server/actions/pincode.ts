"use server";

import { headers } from "next/headers";
import { action } from "@/server/action";
import { getClientIpFromHeaders } from "@/server/log";
import { enforceRateLimit } from "@/server/rate-limit";
import { checkPincodeServiceability } from "@/server/services/pincode";
import { pincodeCheckSchema } from "@/server/validators/pincode";

export const checkPincodeAction = action(pincodeCheckSchema, async (input) => {
  const hdrs = await headers();
  const ip = getClientIpFromHeaders(hdrs);
  await enforceRateLimit("pincode.check", ip, {
    limit: 30,
    windowSeconds: 60,
  });

  return checkPincodeServiceability(input.pincode);
});
