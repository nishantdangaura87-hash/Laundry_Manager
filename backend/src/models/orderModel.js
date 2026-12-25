import pool from "../config/db.js";
import { AppError } from "../utils/AppError.js";
import { normalizePhoneKey } from "../utils/validator.js";
import { findCustomersByNormalizedPhone } from "./customerModel.js";

const KATHMANDU_NOW_SQL = "(NOW() AT TIME ZONE 'Asia/Kathmandu')";
const KATHMANDU_TODAY_SQL = "(NOW() AT TIME ZONE 'Asia/Kathmandu')::date";

export async function createLaundryOrdersTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS laundry_orders (
      order_id SERIAL PRIMARY KEY,
      order_code VARCHAR(20) UNIQUE,
      customer_id INT NOT NULL REFERENCES customers(customer_id) ON DELETE RESTRICT,
      created_by INT REFERENCES users(id) ON DELETE SET NULL,
      order_date DATE NOT NULL DEFAULT CURRENT_DATE,
      collection_date DATE NOT NULL,
      status VARCHAR(20) NOT NULL DEFAULT 'Received'
        CHECK (status IN ('Received', 'Washing', 'Ready', 'Collected')),
      rack_location VARCHAR(50) NOT NULL DEFAULT '',
      total_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
      collected_at TIMESTAMP,
      created_at TIMESTAMP NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMP NOT NULL DEFAULT NOW()
    )
  `);
}

export async function createOrderItemsTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      item_id SERIAL PRIMARY KEY,
      order_id INT NOT NULL REFERENCES laundry_orders(order_id) ON DELETE CASCADE,
      type_id INT NOT NULL REFERENCES clothing_types(type_id) ON DELETE RESTRICT,
      quantity INT NOT NULL CHECK (quantity > 0),
      colour VARCHAR(100) NOT NULL DEFAULT '',
      notes TEXT NOT NULL DEFAULT '',
      unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
      subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0)
    )
  `);
}

function mapOrderRow(row) {
  if (!row) return null;
  return {
    ...row,
    total_amount: Number(row.total_amount),
    item_count: row.item_count !== undefined ? Number(row.item_count) : undefined,
    total_pieces:
      row.total_pieces !== undefined ? Number(row.total_pieces) : undefined,
    days_overdue:
      row.days_overdue !== undefined ? Number(row.days_overdue) : undefined,
  };
}

function mapOrderItemRow(row) {
  return {
    ...row,
    quantity: Number(row.quantity),
    unit_price: Number(row.unit_price),
    subtotal: Number(row.subtotal),
  };
}

function parseOrderIdentifier(idOrCode) {
  const raw = String(idOrCode ?? "").trim();
  if (/^\d+$/.test(raw)) {
    return { byId: Number(raw), byCode: null };
  }
  const normalized = raw.startsWith("#") ? raw.toUpperCase() : `#${raw.toUpperCase()}`;
  return { byId: null, byCode: normalized };
}

async function resolveClothingTypesMap(client, items) {
  const typeIds = [...new Set(items.map((item) => Number(item.type_id)))];
  const result = await client.query(
    `SELECT type_id, type_name, price_per_item
     FROM clothing_types
     WHERE type_id = ANY($1::int[])`,
    [typeIds],
  );

  const map = new Map();
  for (const row of result.rows) {
    map.set(row.type_id, {
      type_id: row.type_id,
      type_name: row.type_name,
      price_per_item: Number(row.price_per_item),
    });
  }

  for (const id of typeIds) {
    if (!map.has(id)) {
      throw new AppError(`Clothing type with id ${id} was not found`, 400);
    }
  }

  return map;
}

async function insertOrderItems(client, orderId, items, typeMap) {
  let totalAmount = 0;

  for (const item of items) {
    const typeId = Number(item.type_id);
    const quantity = Number(item.quantity);
    const clothingType = typeMap.get(typeId);
    const unitPrice = clothingType.price_per_item;
    const subtotal = Number((unitPrice * quantity).toFixed(2));
    totalAmount = Number((totalAmount + subtotal).toFixed(2));

    await client.query(
      `INSERT INTO order_items (order_id, type_id, quantity, colour, notes, unit_price, subtotal)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        orderId,
        typeId,
        quantity,
        (item.colour ?? "").trim(),
        (item.notes ?? "").trim(),
        unitPrice,
        subtotal,
      ],
    );
  }

  return totalAmount;
}

export async function createOrderWithItems({
  customer_id,
  customerPayload,
  customer_conflict_action,
  created_by,
  order_date,
  collection_date,
  rack_location = "",
  items,
}) {
  const client = await pool.connect();
  let orderId;

  try {
    await client.query("BEGIN");

    let resolvedCustomerId = customer_id ? Number(customer_id) : null;
    if (resolvedCustomerId) {
      const custRes = await client.query(
        "SELECT customer_id FROM customers WHERE customer_id = $1",
        [resolvedCustomerId],
      );
      if (custRes.rowCount === 0) {
        throw new AppError("Customer not found", 404);
      }
    } else {
      const rawPhone = customerPayload.phone.trim();
      const storedPhone = normalizePhoneKey(rawPhone) || rawPhone;
      const matches = await findCustomersByNormalizedPhone(
        rawPhone,
        null,
        client,
      );
      const enteredNameNorm = customerPayload.full_name.trim().toLowerCase();
      const sameNameMatch = matches.find(
        (m) => m.full_name.trim().toLowerCase() === enteredNameNorm,
      );

      if (sameNameMatch) {
        resolvedCustomerId = sameNameMatch.customer_id;
      } else if (matches.length > 0 && customer_conflict_action !== "create_new") {
        if (customer_conflict_action === "use_existing") {
          resolvedCustomerId = matches[0].customer_id;
        } else {
          throw new AppError(
            `Phone ${matches[0].phone} already belongs to "${matches[0].full_name}". Confirm whether to use the existing customer or create a separate record.`,
            409,
            {
              conflict: {
                type: "PHONE_NAME_MISMATCH",
                existingCustomer: matches[0],
              },
            },
          );
        }
      } else {
        const createdCust = await client.query(
          `INSERT INTO customers (full_name, phone, address)
           VALUES ($1, $2, $3)
           RETURNING customer_id`,
          [
            customerPayload.full_name.trim(),
            storedPhone,
            (customerPayload.address ?? "").trim(),
          ],
        );
        resolvedCustomerId = createdCust.rows[0].customer_id;
      }
    }

    const typeMap = await resolveClothingTypesMap(client, items);

    const orderInsert = await client.query(
      `INSERT INTO laundry_orders (
         customer_id, created_by, order_date, collection_date, status, rack_location, total_amount
       )
       VALUES ($1, $2, $3, $4, 'Received', $5, 0)
       RETURNING order_id`,
      [
        resolvedCustomerId,
        created_by ?? null,
        order_date,
        collection_date,
        (rack_location ?? "").trim(),
      ],
    );

    orderId = orderInsert.rows[0].order_id;
    const orderCode = `#NL-${100 + orderId}`;
    const totalAmount = await insertOrderItems(client, orderId, items, typeMap);

    await client.query(
      `UPDATE laundry_orders
       SET order_code = $1, total_amount = $2, updated_at = NOW()
       WHERE order_id = $3`,
      [orderCode, totalAmount, orderId],
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return findOrderByIdOrCode(orderId);
}

const ORDER_SELECT_BASE = `
  SELECT
    o.order_id,
    o.order_code,
    o.customer_id,
    c.full_name AS customer_name,
    c.phone AS customer_phone,
    c.address AS customer_address,
    o.created_by,
    TO_CHAR(o.order_date, 'YYYY-MM-DD') AS order_date,
    TO_CHAR(o.collection_date, 'YYYY-MM-DD') AS collection_date,
    o.status,
    o.rack_location,
    o.total_amount,
    o.collected_at,
    TO_CHAR(o.collected_at, 'YYYY-MM-DD') AS actual_collection_date,
    o.created_at,
    o.updated_at,
    (o.status <> 'Collected' AND o.collection_date < ${KATHMANDU_TODAY_SQL}) AS is_overdue,
    CASE
      WHEN o.status <> 'Collected' AND o.collection_date < ${KATHMANDU_TODAY_SQL}
      THEN (${KATHMANDU_TODAY_SQL} - o.collection_date)
      ELSE 0
    END AS days_overdue,
    COUNT(oi.item_id)::INT AS item_count,
    COALESCE(SUM(oi.quantity), 0)::INT AS total_pieces
  FROM laundry_orders o
  INNER JOIN customers c ON c.customer_id = o.customer_id
  LEFT JOIN order_items oi ON oi.order_id = o.order_id
`;

export async function findOrders({
  search = "",
  status = "",
  date = "",
  overdue = false,
  page = 1,
  limit = 10,
}) {
  const conditions = [];
  const params = [];

  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(o.order_code ILIKE $${idx} OR c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx})`,
    );
  }

  if (status && status !== "All") {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }

  if (date) {
    params.push(date);
    conditions.push(`o.collection_date = $${params.length}`);
  }

  if (overdue) {
    conditions.push(
      `(o.status <> 'Collected' AND o.collection_date < ${KATHMANDU_TODAY_SQL})`,
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

  const countQuery = `
    SELECT COUNT(*)::INT AS total
    FROM laundry_orders o
    INNER JOIN customers c ON c.customer_id = o.customer_id
    ${whereClause}
  `;
  const countRes = await pool.query(countQuery, params);
  const total = countRes.rows[0].total;

  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 10));
  const safePage = Math.max(1, Number(page) || 1);
  const offset = (safePage - 1) * safeLimit;

  const dataParams = [...params, safeLimit, offset];
  const limitParam = params.length + 1;
  const offsetParam = params.length + 2;

  const dataQuery = `
    ${ORDER_SELECT_BASE}
    ${whereClause}
    GROUP BY o.order_id, c.customer_id
    ORDER BY o.order_id DESC
    LIMIT $${limitParam} OFFSET $${offsetParam}
  `;

  const result = await pool.query(dataQuery, dataParams);

  return {
    orders: result.rows.map(mapOrderRow),
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function findCollectionOrders({ overdue = false, search = "" }) {
  const conditions = [`o.status = 'Ready'`];
  const params = [];

  if (overdue) {
    conditions.push(`o.collection_date < ${KATHMANDU_TODAY_SQL}`);
  }

  if (search.trim()) {
    params.push(`%${search.trim()}%`);
    const idx = params.length;
    conditions.push(
      `(o.order_code ILIKE $${idx} OR c.full_name ILIKE $${idx} OR c.phone ILIKE $${idx})`,
    );
  }

  const whereClause = `WHERE ${conditions.join(" AND ")}`;

  const [ordersRes, countsRes] = await Promise.all([
    pool.query(
      `
      ${ORDER_SELECT_BASE}
      ${whereClause}
      GROUP BY o.order_id, c.customer_id
      ORDER BY o.collection_date ASC, o.order_id ASC
      `,
      params,
    ),
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status = 'Ready')::INT AS all_ready_count,
        COUNT(*) FILTER (WHERE status = 'Ready' AND collection_date < ${KATHMANDU_TODAY_SQL})::INT AS overdue_ready_count
      FROM laundry_orders
    `),
  ]);

  return {
    orders: ordersRes.rows.map(mapOrderRow),
    counts: {
      allReadyCount: countsRes.rows[0].all_ready_count,
      overdueReadyCount: countsRes.rows[0].overdue_ready_count,
    },
  };
}

export async function findOrderByIdOrCode(idOrCode) {
  const { byId, byCode } = parseOrderIdentifier(idOrCode);
  const whereColumn = byId !== null ? "o.order_id = $1" : "UPPER(o.order_code) = $1";
  const param = byId !== null ? byId : byCode;

  const orderRes = await pool.query(
    `
    ${ORDER_SELECT_BASE}
    WHERE ${whereColumn}
    GROUP BY o.order_id, c.customer_id
    `,
    [param],
  );

  if (orderRes.rowCount === 0) {
    return null;
  }

  const order = mapOrderRow(orderRes.rows[0]);
  const itemsRes = await pool.query(
    `SELECT
       oi.item_id,
       oi.order_id,
       oi.type_id,
       ct.type_name,
       oi.quantity,
       oi.colour,
       oi.notes,
       oi.unit_price,
       oi.subtotal
     FROM order_items oi
     INNER JOIN clothing_types ct ON ct.type_id = oi.type_id
     WHERE oi.order_id = $1
     ORDER BY oi.item_id ASC`,
    [order.order_id],
  );

  return {
    ...order,
    items: itemsRes.rows.map(mapOrderItemRow),
  };
}

export async function updateOrderStatus(idOrCode, status) {
  const existing = await findOrderByIdOrCode(idOrCode);
  if (!existing) {
    return null;
  }

  await pool.query(
    `UPDATE laundry_orders
     SET status = $1::VARCHAR,
         collected_at = CASE
           WHEN $1::VARCHAR = 'Collected' THEN COALESCE(collected_at, ${KATHMANDU_NOW_SQL})
           ELSE NULL
         END,
         updated_at = NOW()
     WHERE order_id = $2`,
    [status, existing.order_id],
  );

  return findOrderByIdOrCode(existing.order_id);
}

export async function updateOrderCollectionDate(idOrCode, collectionDate) {
  const existing = await findOrderByIdOrCode(idOrCode);
  if (!existing) {
    return null;
  }

  if (collectionDate < existing.order_date) {
    throw new AppError("collection_date cannot be earlier than order_date", 400);
  }

  await pool.query(
    `UPDATE laundry_orders
     SET collection_date = $1,
         updated_at = NOW()
     WHERE order_id = $2`,
    [collectionDate, existing.order_id],
  );

  return findOrderByIdOrCode(existing.order_id);
}

export async function updateOrder(idOrCode, { collection_date, rack_location, status, items }) {
  const existing = await findOrderByIdOrCode(idOrCode);
  if (!existing) {
    return null;
  }

  const nextCollectionDate = collection_date ?? existing.collection_date;
  if (nextCollectionDate < existing.order_date) {
    throw new AppError("collection_date cannot be earlier than order_date", 400);
  }

  const nextStatus = status ?? existing.status;
  const nextRack =
    rack_location !== undefined ? rack_location.trim() : existing.rack_location;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let nextTotal = existing.total_amount;
    if (Array.isArray(items)) {
      const typeMap = await resolveClothingTypesMap(client, items);
      await client.query("DELETE FROM order_items WHERE order_id = $1", [
        existing.order_id,
      ]);
      nextTotal = await insertOrderItems(client, existing.order_id, items, typeMap);
    }

    await client.query(
      `UPDATE laundry_orders
       SET collection_date = $1,
           rack_location = $2,
           status = $3::VARCHAR,
           total_amount = $4,
           collected_at = CASE
             WHEN $3::VARCHAR = 'Collected' THEN COALESCE(collected_at, ${KATHMANDU_NOW_SQL})
             ELSE NULL
           END,
           updated_at = NOW()
       WHERE order_id = $5`,
      [nextCollectionDate, nextRack, nextStatus, nextTotal, existing.order_id],
    );

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }

  return findOrderByIdOrCode(existing.order_id);
}

export async function deleteOrder(idOrCode) {
  const existing = await findOrderByIdOrCode(idOrCode);
  if (!existing) {
    return null;
  }

  await pool.query("DELETE FROM laundry_orders WHERE order_id = $1", [
    existing.order_id,
  ]);
  return existing;
}

export async function getDashboardSummary() {
  const [summaryRes, recentRes] = await Promise.all([
    pool.query(`
      SELECT
        COUNT(*) FILTER (WHERE status <> 'Collected')::INT AS total_active,
        COUNT(*) FILTER (WHERE status = 'Received')::INT AS received,
        COUNT(*) FILTER (WHERE status = 'Washing')::INT AS washing,
        COUNT(*) FILTER (WHERE status = 'Ready')::INT AS ready,
        COUNT(*) FILTER (WHERE status = 'Collected')::INT AS collected,
        COUNT(*) FILTER (WHERE status <> 'Collected' AND collection_date < ${KATHMANDU_TODAY_SQL})::INT AS overdue,
        COUNT(*) FILTER (WHERE status <> 'Collected' AND collection_date = ${KATHMANDU_TODAY_SQL})::INT AS due_today,
        COUNT(*) FILTER (WHERE status = 'Collected' AND collected_at IS NOT NULL AND collected_at::date = ${KATHMANDU_TODAY_SQL})::INT AS collected_today_count,
        COALESCE(SUM(total_amount) FILTER (WHERE status = 'Collected' AND collected_at IS NOT NULL AND collected_at::date = ${KATHMANDU_TODAY_SQL}), 0)::NUMERIC(10, 2) AS collected_today_revenue,
        COALESCE(SUM(total_amount), 0)::NUMERIC(10, 2) AS total_revenue,
        COALESCE(SUM(total_amount) FILTER (WHERE status = 'Collected'), 0)::NUMERIC(10, 2) AS collected_revenue
      FROM laundry_orders
    `),
    pool.query(`
      ${ORDER_SELECT_BASE}
      WHERE o.status <> 'Collected'
      GROUP BY o.order_id, c.customer_id
      ORDER BY
        (o.collection_date < ${KATHMANDU_TODAY_SQL}) DESC,
        o.collection_date ASC,
        o.order_id DESC
      LIMIT 5
    `),
  ]);

  const rawSummary = summaryRes.rows[0];
  return {
    summary: {
      totalActive: rawSummary.total_active,
      received: rawSummary.received,
      washing: rawSummary.washing,
      ready: rawSummary.ready,
      collected: rawSummary.collected,
      overdue: rawSummary.overdue,
      dueToday: rawSummary.due_today,
      collectedTodayCount: rawSummary.collected_today_count,
      collectedTodayRevenue: Number(rawSummary.collected_today_revenue),
      totalRevenue: Number(rawSummary.total_revenue),
      collectedRevenue: Number(rawSummary.collected_revenue),
    },
    recentActiveBatches: recentRes.rows.map(mapOrderRow),
  };
}
