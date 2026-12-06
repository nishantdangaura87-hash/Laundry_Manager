import pool from "../config/db.js";

export async function createUsersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      email VARCHAR(255) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) NOT NULL DEFAULT 'staff'
        CHECK (role IN ('owner', 'staff')),
      shift VARCHAR(50) NOT NULL DEFAULT 'Morning',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

const PUBLIC_COLUMNS = "id, name, email, role, shift, created_at";

export async function findByEmail(email) {
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [
    email,
  ]);
  return result.rows[0];
}

export async function findById(id) {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = $1`,
    [id],
  );
  return result.rows[0];
}

export async function createUser(
  name,
  email,
  passwordHash,
  role = "staff",
  shift = "Morning",
) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, shift)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role, shift],
  );
  return result.rows[0];
}
