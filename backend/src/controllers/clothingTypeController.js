import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { validateClothingType } from "../utils/validator.js";
import {
  findAllClothingTypes,
  findClothingTypeById,
  createClothingType,
  updateClothingType,
  deleteClothingType,
} from "../models/clothingTypeModel.js";

function parsePositiveId(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError("Invalid clothing type ID", 400);
  }
  return id;
}

export async function getClothingTypes(req, res) {
  const clothingTypes = await findAllClothingTypes();
  res.json({ clothingTypes });
}

export async function getClothingTypeById(req, res) {
  const id = parsePositiveId(req.params.id);
  const clothingType = await findClothingTypeById(id);
  if (!clothingType) {
    throw new AppError("Clothing type not found", 404);
  }
  res.json({ clothingType });
}

export async function addClothingType(req, res) {
  const error = validateClothingType(req.body, false);
  if (error) {
    throw new AppError(error, 400);
  }

  const clothingType = await createClothingType(req.body);
  res.status(201).json({
    message: "Clothing type created successfully",
    clothingType,
  });
}

export async function editClothingType(req, res) {
  const id = parsePositiveId(req.params.id);
  const error = validateClothingType(req.body, true);
  if (error) {
    throw new AppError(error, 400);
  }

  const clothingType = await updateClothingType(id, req.body);
  if (!clothingType) {
    throw new AppError("Clothing type not found", 404);
  }

  res.json({
    message: "Clothing type updated successfully",
    clothingType,
  });
}

export async function removeClothingType(req, res) {
  const id = parsePositiveId(req.params.id);
  const existing = await findClothingTypeById(id);
  if (!existing) {
    throw new AppError("Clothing type not found", 404);
  }

  const usageRes = await pool.query(
    `SELECT COUNT(*)::INT AS count FROM order_items WHERE type_id = $1`,
    [id],
  );
  const usageCount = usageRes.rows[0]?.count ?? 0;
  if (usageCount > 0) {
    throw new AppError(
      `Cannot delete "${existing.type_name}" because it is used in ${usageCount} existing order item${usageCount === 1 ? "" : "s"}.`,
      409,
    );
  }

  const clothingType = await deleteClothingType(id);
  res.json({
    message: "Clothing type deleted successfully",
    clothingType,
  });
}
