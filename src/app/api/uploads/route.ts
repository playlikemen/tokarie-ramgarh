import { NextResponse } from "next/server";
import { requireStaff } from "@/server/auth/guards";
import { toActionError, toHttpStatus } from "@/server/errors";
import { storeUploadedImage } from "@/server/storage";

export async function POST(req: Request) {
  try {
    const ctx = await requireStaff(req.headers);
    if (
      !ctx.permissions.has("products.write") &&
      !ctx.permissions.has("categories.write") &&
      !ctx.permissions.has("sellers.write") &&
      !ctx.permissions.has("content.write") &&
      !ctx.permissions.has("settings.write")
    ) {
      return NextResponse.json(
        { ok: false, error: { code: "FORBIDDEN", message: "Permission denied." } },
        { status: 403 },
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    const folderRaw = formData.get("folder");
    const folder = typeof folderRaw === "string" ? folderRaw : "catalog";

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: { code: "VALIDATION", message: "No image file supplied." } },
        { status: 400 },
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const stored = await storeUploadedImage(Buffer.from(arrayBuf), folder);

    return NextResponse.json({ ok: true, data: stored });
  } catch (error) {
    const actionErr = toActionError(error);
    return NextResponse.json(
      { ok: false, error: actionErr },
      { status: toHttpStatus(actionErr.code) },
    );
  }
}
