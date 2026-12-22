import { AppError } from "../utils/AppError.js";
import { setAvatar, setDocument } from "../models/userModel.js";
import { removeUpload } from "../utils/files.js";

export async function updateAvatar(req, res) {
  if (!req.file) {
    throw new AppError("Choose an image to upload", 400);
  }
  const newPath = `avatars/${req.file.filename}`;
  const oldPath = req.user.avatar_path;
  try {
    const user = await setAvatar(req.user.id, newPath);
    await removeUpload(oldPath);
    res.json({ message: "Profile picture updated", user });
  } catch (error) {
    await removeUpload(newPath);
    throw error;
  }
}

export async function deleteAvatar(req, res) {
  if (req.user.role !== "owner") {
    throw new AppError(
      "Profile picture is mandatory for staff accounts and cannot be removed",
      403,
    );
  }
  const oldPath = req.user.avatar_path;
  const user = await setAvatar(req.user.id, null);
  await removeUpload(oldPath);
  res.json({ message: "Profile picture removed", user });
}

export async function uploadDocument(req, res) {
  if (!req.file) {
    throw new AppError("Choose a PDF file to upload", 400);
  }
  const newPath = `documents/${req.file.filename}`;
  const oldPath = req.user.document_path;
  try {
    const user = await setDocument(req.user.id, newPath);
    await removeUpload(oldPath);
    res.json({ message: "Document uploaded successfully", user });
  } catch (error) {
    await removeUpload(newPath);
    throw error;
  }
}
