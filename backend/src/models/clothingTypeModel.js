import pool from "../config/db.js";

const DEFAULT_CLOTHING_TYPES = [
  { type_name: "Shirt", price_per_item: 60 },
  { type_name: "Pant", price_per_item: 80 },
  { type_name: "T-Shirt", price_per_item: 50 },
  { type_name: "Jacket", price_per_item: 150 },
  { type_name: "Coat / Blazer", price_per_item: 200 },
  { type_name: "Suit (2-Piece)", price_per_item: 300 },
  { type_name: "Kurta / Sari", price_per_item: 120 },
  { type_name: "Bed Sheet", price_per_item: 100 },
  { type_name: "Blanket", price_per_item: 250 },
];

export async function createClothingTypesTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS clothing_types (
      type_id SERIAL PRIMARY KEY,
      type_name VARCHAR(100) UNIQUE NOT NULL,
      price_per_item NUMERIC(10, 2) NOT NULL CHECK (price_per_item >= 0),
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function seedDefaultClothingTypes() {
  const countRes = await pool.query("SELECT COUNT(*)::INT AS count FROM clothing_types");
  if (countRes.rows[0].count > 0) {
    return;
  }

  for (const item of DEFAULT_CLOTHING_TYPES) {
    await pool.query(
      `INSERT INTO clothing_types (type_name, price_per_item)
       VALUES ($1, $2)
       ON CONFLICT (type_name) DO NOTHING`,
      [item.type_name, item.price_per_item],
    );
  }
}

function mapClothingType(row) {
  if (!row) return null;
  return {
    ...row,
    price_per_item: Number(row.price_per_item),
  };
}

export async function findAllClothingTypes() {
  const result = await pool.query(
    `SELECT type_id, type_name, price_per_item, created_at
     FROM clothing_types
     ORDER BY type_id ASC`,
  );
  return result.rows.map(mapClothingType);
}

export async function findClothingTypeById(typeId) {
  const result = await pool.query(
    `SELECT type_id, type_name, price_per_item, created_at
     FROM clothing_types
     WHERE type_id = $1`,
    [typeId],
  );
  return mapClothingType(result.rows[0]);
}

export async function createClothingType({ type_name, price_per_item }) {
  const result = await pool.query(
    `INSERT INTO clothing_types (type_name, price_per_item)
     VALUES ($1, $2)
     RETURNING type_id, type_name, price_per_item, created_at`,
    [type_name.trim(), Number(price_per_item)],
  );
  return mapClothingType(result.rows[0]);
}

export async function updateClothingType(typeId, { type_name, price_per_item }) {
  const existing = await findClothingTypeById(typeId);
  if (!existing) {
    return null;
  }

  const nextName =
    type_name !== undefined ? type_name.trim() : existing.type_name;
  const nextPrice =
    price_per_item !== undefined
      ? Number(price_per_item)
      : existing.price_per_item;

  const result = await pool.query(
    `UPDATE clothing_types
     SET type_name = $1, price_per_item = $2
     WHERE type_id = $3
     RETURNING type_id, type_name, price_per_item, created_at`,
    [nextName, nextPrice, typeId],
  );
  return mapClothingType(result.rows[0]);
}

export async function deleteClothingType(typeId) {
  const result = await pool.query(
    `DELETE FROM clothing_types
     WHERE type_id = $1
     RETURNING type_id, type_name, price_per_item, created_at`,
    [typeId],
  );
  return mapClothingType(result.rows[0]);
}
