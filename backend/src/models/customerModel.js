import pool from "../config/db.js";
import { normalizePhoneKey } from "../utils/validator.js";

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
    `SELECT c.customer_id, c.full_name, c.phone, c.address, c.created_at,
            COUNT(o.order_id)::INT AS order_count
     FROM customers c
     LEFT JOIN laundry_orders o ON o.customer_id = c.customer_id
     WHERE c.customer_id = $1
     GROUP BY c.customer_id`,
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

export async function findCustomersByNormalizedPhone(
  phone,
  excludeCustomerId = null,
  client = pool,
) {
  const key = normalizePhoneKey(phone);
  if (!key) return [];
  const params = [key];
  let excludeClause = "";
  if (excludeCustomerId) {
    params.push(excludeCustomerId);
    excludeClause = `AND customer_id <> $2`;
  }
  const result = await client.query(
    `SELECT customer_id, full_name, phone, address, created_at
     FROM customers
     WHERE (
       CASE
         WHEN length(regexp_replace(phone, '[^0-9]', '', 'g')) = 13
              AND regexp_replace(phone, '[^0-9]', '', 'g') LIKE '977%'
         THEN substr(regexp_replace(phone, '[^0-9]', '', 'g'), 4)
         ELSE regexp_replace(phone, '[^0-9]', '', 'g')
       END
     ) = $1
     ${excludeClause}
     ORDER BY customer_id ASC`,
    params,
  );
  return result.rows;
}

export async function countOrdersByCustomerId(customerId) {
  const result = await pool.query(
    `SELECT COUNT(*)::INT AS count
     FROM laundry_orders
     WHERE customer_id = $1`,
    [customerId],
  );
  return result.rows[0]?.count ?? 0;
}

export async function createCustomer({ full_name, phone, address = "" }) {
  const normalizedKey = normalizePhoneKey(phone);
  const storedPhone = normalizedKey || phone.trim();
  const result = await pool.query(
    `INSERT INTO customers (full_name, phone, address)
     VALUES ($1, $2, $3)
     RETURNING customer_id, full_name, phone, address, created_at`,
    [full_name.trim(), storedPhone, (address ?? "").trim()],
  );
  return { ...result.rows[0], order_count: 0 };
}

export async function updateCustomer(customerId, { full_name, phone, address = "" }) {
  const normalizedKey = normalizePhoneKey(phone);
  const storedPhone = normalizedKey || phone.trim();
  const result = await pool.query(
    `UPDATE customers
     SET full_name = $1, phone = $2, address = $3
     WHERE customer_id = $4
     RETURNING customer_id, full_name, phone, address, created_at`,
    [full_name.trim(), storedPhone, (address ?? "").trim(), customerId],
  );
  if (!result.rows[0]) return null;
  const orderCount = await countOrdersByCustomerId(customerId);
  return { ...result.rows[0], order_count: orderCount };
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
