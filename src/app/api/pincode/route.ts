import { NextResponse } from "next/server";
import { z } from "zod";
import { checkPincodeServiceability } from "@/server/services/pincode";

const QuerySchema = z.object({
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, "Invalid 6-digit PIN code."),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const parsed = QuerySchema.safeParse({
    pincode: searchParams.get("pincode") ?? "",
  });
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid PIN code." },
      { status: 400 },
    );
  }
  const result = await checkPincodeServiceability(parsed.data.pincode);
  return NextResponse.json({ ok: true, data: result });
}
