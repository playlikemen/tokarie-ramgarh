import { NextResponse } from "next/server";
import { z } from "zod";
import { requireStaff } from "@/server/auth/guards";
import { httpStatusForErrorCode, toActionError } from "@/server/errors";
import { assertCan } from "@/server/rbac/can";
import { createAdminOrdersCsvExport } from "@/server/services/admin-orders";
import { adminOrderListQuerySchema } from "@/server/validators/admin-orders";

export async function GET(req: Request) {
  try {
    const ctx = await requireStaff(req.headers);
    assertCan(ctx, "orders.export");

    const { searchParams } = new URL(req.url);
    const rawIds = searchParams
      .getAll("ids")
      .flatMap((part) => part.split(","))
      .map((part) => part.trim())
      .filter(Boolean);

    const parsed = adminOrderListQuerySchema.parse({
      q: searchParams.get("q") || undefined,
      status: searchParams.get("status") || "all",
      paymentStatus: searchParams.get("paymentStatus") || "all",
      paymentMethod: searchParams.get("paymentMethod") || "all",
      customerId: searchParams.get("customerId") || undefined,
      from: searchParams.get("from") || undefined,
      to: searchParams.get("to") || undefined,
      ids: rawIds.length > 0 ? rawIds : undefined,
      sort: searchParams.get("sort") || "placedAt",
      sortDir: searchParams.get("sortDir") || "desc",
    });

    const { filename, stream } = await createAdminOrdersCsvExport(ctx, parsed);

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof z.core.$ZodError) {
      const actionErr = toActionError(err);
      return NextResponse.json({ ok: false, error: actionErr }, { status: 400 });
    }
    const actionErr = toActionError(err);
    return NextResponse.json(
      { ok: false, error: actionErr },
      { status: httpStatusForErrorCode(actionErr.code) },
    );
  }
}
