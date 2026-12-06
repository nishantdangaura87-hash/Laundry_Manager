import pool from "../config/db.js";

export async function createCustomersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS customers (
      customer_id SERIAL PRIMARY KEY,
      full_name VARCHAR(100) NOT NULL,
      phone VARCHAR(20) NOT NULL,
      address VARCHAR(255) NOT NULL DEFAULT '',
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function findAllCustomers(search = "") {
  const trimmed = search.trim();
  if (trimmed) {
    const pattern = `%${trimmed}%`;
    const result = await pool.query(
      `SELECT c.customer_id, c.full_name, c.phone, c.address, c.created_at,
              COUNT(o.order_id)::INT AS order_count
       FROM customers c
       LEFT JOIN laundry_orders o ON o.customer_id = c.customer_id
       WHERE c.full_name ILIKE $1 OR c.phone ILIKE $1 OR c.address ILIKE $1
       GROUP BY c.customer_id
       ORDER BY c.customer_id DESC`,
      [pattern],
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT c.customer_id, c.full_name, c.phone, c.address, c.created_at,
            COUNT(o.order_id)::INT AS order_count
     FROM customers c
     LEFT JOIN laundry_orders o ON o.customer_id = c.customer_id
     GROUP BY c.customer_id
     ORDER BY c.customer_id DESC`,
  );
  return result.rows;
}

export async function findCustomerById(customerId) {
  const result = await pool.query(
    `SELECT customer_id, full_name, phone, address, created_at
     FROM customers
     WHERE customer_id = $1`,
    [customerId],
  );
  return result.rows[0] || null;
}

export async function findCustomerByPhone(phone) {
  const result = await pool.query(
    `SELECT customer_id, full_name, phone, address, created_at
     FROM customers
     WHERE phone = $1
     LIMIT 1`,
    [phone],
  );
  return result.rows[0] || null;
}

export async function createCustomer({ full_name, phone, address = "" }) {
  const result = await pool.query(
    `INSERT INTO customers (full_name, phone, address)
     VALUES ($1, $2, $3)
     RETURNING customer_id, full_name, phone, address, created_at`,
    [full_name.trim(), phone.trim(), (address ?? "").trim()],
  );
  return result.rows[0];
}

export async function updateCustomer(customerId, { full_name, phone, address = "" }) {
  const result = await pool.query(
    `UPDATE customers
     SET full_name = $1, phone = $2, address = $3
     WHERE customer_id = $4
     RETURNING customer_id, full_name, phone, address, created_at`,
    [full_name.trim(), phone.trim(), (address ?? "").trim(), customerId],
  );
  return result.rows[0] || null;
}

export async function deleteCustomer(customerId) {
  const result = await pool.query(
    `DELETE FROM customers
     WHERE customer_id = $1
     RETURNING customer_id, full_name, phone, address, created_at`,
    [customerId],
  );
  return result.rows[0] || null;
}
