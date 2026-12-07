import "server-only";
import { put } from "@vercel/blob";
import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { env } from "@/env";
import { features } from "@/server/config";
import { AppError } from "@/server/errors";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

type AllowedImageExt = "png" | "jpg" | "webp";

function detectImageType(buffer: Buffer): {
  ext: AllowedImageExt;
  mime: string;
} | null {
  if (buffer.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { ext: "png", mime: "image/png" };
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }

  // WEBP: "RIFF" .... "WEBP"
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export interface StoredUploadResult {
  url: string;
  mime: string;
  sizeBytes: number;
  provider: "vercel_blob" | "local_dev";
}

export async function storeUploadedImage(
  buffer: Buffer,
  folder = "uploads",
): Promise<StoredUploadResult> {
  if (buffer.byteLength === 0) {
    throw AppError.validation("Uploaded file is empty.");
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw AppError.validation("Image file must be 5 MB or smaller.");
  }

  const detected = detectImageType(buffer);
  if (!detected) {
    throw AppError.validation(
      "Only PNG, JPEG, and WEBP image files are accepted.",
    );
  }

  const safeFolder = folder.replace(/[^a-z0-9/_-]/gi, "") || "uploads";
  const fileName = `${Date.now()}-${randomBytes(8).toString("hex")}.${detected.ext}`;

  if (features.blobStorage && env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`${safeFolder}/${fileName}`, buffer, {
      access: "public",
      contentType: detected.mime,
      token: env.BLOB_READ_WRITE_TOKEN,
    });
    return {
      url: blob.url,
      mime: detected.mime,
      sizeBytes: buffer.byteLength,
      provider: "vercel_blob",
    };
  }

  if (env.NODE_ENV === "production") {
    throw AppError.validation(
      "Blob storage is not configured in production (missing BLOB_READ_WRITE_TOKEN).",
    );
  }

  const targetDir = join(process.cwd(), "public", "uploads", safeFolder);
  await mkdir(targetDir, { recursive: true });
  await writeFile(join(targetDir, fileName), buffer);

  return {
    url: `/uploads/${safeFolder}/${fileName}`,
    mime: detected.mime,
    sizeBytes: buffer.byteLength,
    provider: "local_dev",
  };
}
