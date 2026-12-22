import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import multer from "multer";
import { AppError } from "../utils/AppError.js";
import { UPLOAD_ROOT } from "../config/path.js";

const IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const PDF_TYPES = {
  "application/pdf": ".pdf",
};

function createUploader({ folder, types, maxSize, field }) {
  const directory = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(directory, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: directory,
      filename: (req, file, cb) => {
        cb(null, crypto.randomUUID() + types[file.mimetype]);
      },
    }),
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!types[file.mimetype]) {
        return cb(new AppError("File type not allowed", 400));
      }
      cb(null, true);
    },
  });

  return upload.single(field);
}

export const uploadAvatar = createUploader({
  folder: "avatars",
  types: IMAGE_TYPES,
  maxSize: 2 * 1024 * 1024,
  field: "avatar",
});

export const uploadPdf = createUploader({
  folder: "documents",
  types: PDF_TYPES,
  maxSize: 5 * 1024 * 1024,
  field: "file",
});
