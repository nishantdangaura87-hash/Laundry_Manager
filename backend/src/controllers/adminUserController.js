import { AppError } from "../utils/AppError.js";
import {
  deleteUserById,
  findAllUsers,
  updateUserByAdmin,
} from "../models/userModel.js";
import { removeUpload } from "../utils/files.js";

export async function listUsers(req, res) {
  const users = await findAllUsers();
  res.json({ users });
}

export async function updateUser(req, res) {
  const id = Number(req.params.id);
  const { role, shift } = req.body ?? {};
  if (role && !["owner", "staff"].includes(role)) {
    throw new AppError("Role must be owner or staff", 400);
  }
  const user = await updateUserByAdmin(id, { role, shift });
  if (!user) {
    throw new AppError("User not found", 404);
  }
  res.json({ message: "User updated successfully", user });
}

export async function removeUser(req, res) {
  const id = Number(req.params.id);
  if (id === req.userId) {
    throw new AppError("You cannot delete your own account", 400);
  }
  const user = await deleteUserById(id);
  if (!user) {
    throw new AppError("User not found", 404);
  }
  await removeUpload(user.avatar_path);
  await removeUpload(user.document_path);
  res.json({ message: "User deleted successfully", user });
}
