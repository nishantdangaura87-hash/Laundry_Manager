import bcrypt from "bcryptjs";
import { AppError } from "../utils/AppError.js";
import { validateRegister, validateLogin } from "../utils/validator.js";
import {
  signToken,
  COOKIE_NAME,
  cookieOptions,
  clearCookieOptions,
} from "../utils/token.js";
import { createUser, findByEmail, findById } from "../models/userModel.js";
import { removeUpload } from "../utils/files.js";

export async function register(req, res) {
  const error = validateRegister(req.body);
  if (error) {
    if (req.file) await removeUpload(`avatars/${req.file.filename}`);
    throw new AppError(error, 400);
  }

  const name = req.body.name.trim();
  const email = req.body.email.trim().toLowerCase();
  const role = req.body.role || "staff";
  const shift =
    typeof req.body.shift === "string" && req.body.shift.trim()
      ? req.body.shift.trim()
      : "Morning";

  // Profile picture is mandatory for staff users, optional for owner (admin)
  if (role !== "owner" && !req.file) {
    throw new AppError(
      "Profile picture is required for staff registration",
      400,
    );
  }

  const avatarPath = req.file ? `avatars/${req.file.filename}` : null;

  try {
    const existing = await findByEmail(email);
    if (existing) {
      throw new AppError("Email already registered", 409);
    }

    const passwordHash = await bcrypt.hash(req.body.password, 10);
    const user = await createUser(
      name,
      email,
      passwordHash,
      role,
      shift,
      avatarPath,
    );

    res.status(201).json({ message: "Registered successfully", user });
  } catch (err) {
    if (avatarPath) await removeUpload(avatarPath);
    throw err;
  }
}

export async function login(req, res) {
  const error = validateLogin(req.body);
  if (error) {
    throw new AppError(error, 400);
  }

  const email = req.body.email.trim().toLowerCase();
  const user = await findByEmail(email);
  const passwordMatches = user
    ? await bcrypt.compare(req.body.password, user.password_hash)
    : false;

  if (!user || !passwordMatches) {
    throw new AppError("Invalid email or password", 401);
  }

  const token = signToken(user.id, user.role);
  res.cookie(COOKIE_NAME, token, cookieOptions);
  res.json({
    message: "Logged in successfully",
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      shift: user.shift,
      avatar_path: user.avatar_path,
      document_path: user.document_path,
      created_at: user.created_at,
    },
  });
}

export async function me(req, res) {
  const user = await findById(req.userId);
  if (!user) {
    throw new AppError("User no longer exists", 401);
  }
  res.json({ user });
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, clearCookieOptions);
  res.json({ message: "Logged out successfully" });
}
