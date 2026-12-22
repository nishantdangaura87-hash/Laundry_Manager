import fs from "node:fs/promises";
import path from "node:path";
import { AppError } from "../utils/AppError.js";

const ascii = (buffer, start, end) => buffer.toString("ascii", start, end);

const SIGNATURES = {
  ".jpg": (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  ".png": (b) => b[0] === 0x89 && ascii(b, 1, 4) === "PNG",
  ".webp": (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 12) === "WEBP",
  ".pdf": (b) => ascii(b, 0, 5) === "%PDF-",
};

export async function checkFileSignature(req, res, next) {
  if (!req.file) return next();
  const extension = path.extname(req.file.filename);
  const buffer = Buffer.alloc(12);
  const handle = await fs.open(req.file.path, "r");
  try {
    await handle.read(buffer, 0, 12, 0);
  } finally {
    await handle.close();
  }
  if (!SIGNATURES[extension]?.(buffer)) {
    await fs.unlink(req.file.path).catch(() => {});
    throw new AppError("File content does not match its type", 400);
  }
  next();
}
