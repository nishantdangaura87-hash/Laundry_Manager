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
      avatar_path TEXT,
      document_path TEXT,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_path TEXT");
  await pool.query("ALTER TABLE users ADD COLUMN IF NOT EXISTS document_path TEXT");
}

const PUBLIC_COLUMNS =
  "id, name, email, role, shift, avatar_path, document_path, created_at";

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

export async function findAllUsers() {
  const result = await pool.query(
    `SELECT ${PUBLIC_COLUMNS} FROM users ORDER BY id`,
  );
  return result.rows;
}

export async function createUser(
  name,
  email,
  passwordHash,
  role = "staff",
  shift = "Morning",
  avatarPath = null,
) {
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role, shift, avatar_path)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING ${PUBLIC_COLUMNS}`,
    [name, email, passwordHash, role, shift, avatarPath],
  );
  return result.rows[0];
}

export async function setAvatar(id, avatarPath) {
  const result = await pool.query(
    `UPDATE users SET avatar_path = $1 WHERE id = $2 RETURNING ${PUBLIC_COLUMNS}`,
    [avatarPath, id],
  );
  return result.rows[0];
}

export async function setDocument(id, documentPath) {
  const result = await pool.query(
    `UPDATE users SET document_path = $1 WHERE id = $2 RETURNING ${PUBLIC_COLUMNS}`,
    [documentPath, id],
  );
  return result.rows[0];
}

export async function updateUserByAdmin(id, { role, shift }) {
  const result = await pool.query(
    `UPDATE users
     SET role = COALESCE($1, role),
         shift = COALESCE($2, shift)
     WHERE id = $3
     RETURNING ${PUBLIC_COLUMNS}`,
    [role ?? null, shift ?? null, id],
  );
  return result.rows[0];
}

export async function deleteUserById(id) {
  const result = await pool.query(
    `DELETE FROM users WHERE id = $1 RETURNING ${PUBLIC_COLUMNS}`,
    [id],
  );
  return result.rows[0];
}
