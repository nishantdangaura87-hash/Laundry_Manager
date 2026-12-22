import fs from "node:fs/promises";
import path from "node:path";
import { UPLOAD_ROOT } from "../config/path.js";

export function uploadPath(relativePath) {
  return path.join(UPLOAD_ROOT, relativePath);
}

export async function removeUpload(relativePath) {
  if (!relativePath) return;
  const fullPath = uploadPath(relativePath);
  if (!fullPath.startsWith(UPLOAD_ROOT)) return;
  await fs.unlink(fullPath).catch(() => {});
}
