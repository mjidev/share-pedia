import fs from "fs/promises";
import path from "path";
import { nanoid } from "nanoid";

export async function uploadFile(
  buffer: Buffer,
  originalName: string,
  mimeType: string
): Promise<string> {
  const provider = process.env.UPLOAD_PROVIDER || "local";

  if (provider === "s3") {
    // Future: AWS S3 upload
    throw new Error("S3 upload not configured yet. Use UPLOAD_PROVIDER=local");
  }

  return uploadLocal(buffer, originalName, mimeType);
}

async function uploadLocal(
  buffer: Buffer,
  originalName: string,
  _mimeType: string
): Promise<string> {
  const ext = path.extname(originalName).toLowerCase();
  const filename = `${nanoid(12)}${ext}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  return `/uploads/${filename}`;
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

export function validateFile(mimeType: string, size: number): string | null {
  if (!ALLOWED_TYPES.includes(mimeType)) {
    return "Only JPEG, PNG, WebP, and GIF images are allowed";
  }
  if (size > MAX_SIZE) {
    return "File size must be less than 5MB";
  }
  return null;
}
