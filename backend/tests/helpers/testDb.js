import express from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";

export const ALLOWED_TEST_DATABASES = new Set([
  "laundry_manager_test",
  "laundry_manager_test_copy",
]);

export function resolveSafeTestDbName(candidate = process.env.DB_NAME) {
  const target = candidate && String(candidate).trim()
    ? String(candidate).trim()
    : "laundry_manager_test";
  if (!ALLOWED_TEST_DATABASES.has(target)) {
    throw new Error(
      `Refusing to run database tests against "${target}". DB_NAME must be strictly laundry_manager_test or laundry_manager_test_copy.`,
    );
  }
  return target;
}

export async function assertCurrentDatabaseIsTest(pool) {
  const res = await pool.query("SELECT current_database() AS db");
  const currentDb = res.rows[0]?.db;
  if (!ALLOWED_TEST_DATABASES.has(currentDb)) {
    throw new Error(
      `ABORTED: current_database() is "${currentDb}", expected laundry_manager_test or laundry_manager_test_copy.`,
    );
  }
  return currentDb;
}

export async function initTestEnvironment() {
  const safeDb = resolveSafeTestDbName(
    process.env.TEST_DB_NAME || process.env.DB_NAME || "laundry_manager_test",
  );
  process.env.DB_NAME = safeDb;

  const { default: pool } = await import("../../src/config/db.js");
  await assertCurrentDatabaseIsTest(pool);

  const { initDb } = await import("../../src/config/initDb.js");
  await initDb();

  return { pool, dbName: safeDb };
}

export async function resetTestTables(pool) {
  await assertCurrentDatabaseIsTest(pool);
  await pool.query(
    "TRUNCATE TABLE order_items, laundry_orders, customers, clothing_types, users RESTART IDENTITY CASCADE",
  );
  const { seedDefaultClothingTypes } = await import(
    "../../src/models/clothingTypeModel.js"
  );
  await seedDefaultClothingTypes();
}

export async function seedTestUsers(pool) {
  await assertCurrentDatabaseIsTest(pool);
  const { createUser } = await import("../../src/models/userModel.js");
  const hash = await bcrypt.hash("test-pass-123", 10);

  const owner = await createUser(
    "Test Owner",
    "test-owner@example.com",
    hash,
    "owner",
    "Full Day",
    null,
  );
  const staff = await createUser(
    "Test Staff",
    "test-staff@example.com",
    hash,
    "staff",
    "Morning",
    "avatars/test-staff.png",
  );
  return { owner, staff, password: "test-pass-123" };
}

export async function startTestServer() {
  const { pool, dbName } = await initTestEnvironment();

  const [
    { corsMiddleware },
    { authorize, protect },
    { notFound },
    { errorHandler },
    { default: authRoutes },
    { default: customerRoutes },
    { default: clothingTypeRoutes },
    { default: orderRoutes },
    { default: dashboardRoutes },
    { default: profileRoutes },
    { default: adminUserRoutes },
  ] = await Promise.all([
    import("../../src/middleware/cors.js"),
    import("../../src/middleware/authMiddleware.js"),
    import("../../src/middleware/notFound.js"),
    import("../../src/middleware/errorHandler.js"),
    import("../../src/routes/authRoutes.js"),
    import("../../src/routes/customerRoutes.js"),
    import("../../src/routes/clothingTypeRoutes.js"),
    import("../../src/routes/orderRoutes.js"),
    import("../../src/routes/dashboardRoutes.js"),
    import("../../src/routes/profileRoutes.js"),
    import("../../src/routes/adminUserRoutes.js"),
  ]);

  const app = express();
  app.use(corsMiddleware);
  app.use(express.json());
  app.use(cookieParser());
  app.use("/api/auth", authRoutes);
  app.use("/api/profile", protect, profileRoutes);
  app.use("/api/admin/users", protect, authorize("owner"), adminUserRoutes);
  app.use("/api/customers", protect, customerRoutes);
  app.use("/api/clothing-types", clothingTypeRoutes);
  app.use("/api/orders", protect, orderRoutes);
  app.use("/api/dashboard", protect, dashboardRoutes);
  app.use(notFound);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const srv = app.listen(0, "127.0.0.1", () => resolve(srv));
  });
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}/api`;

  return {
    pool,
    dbName,
    baseUrl,
    server,
    async close() {
      await new Promise((resolve) => server.close(resolve));
      await pool.end();
    },
  };
}

export async function apiRequest(
  baseUrl,
  path,
  { method = "GET", body, cookie } = {},
) {
  const headers = {};
  let finalBody;
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    finalBody = JSON.stringify(body);
  }
  if (cookie) {
    headers.Cookie = cookie;
  }

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: finalBody,
  });
  const setCookie = res.headers.get("set-cookie");
  const data = await res.json().catch(() => null);
  return { status: res.status, data, setCookie };
}

export async function loginAs(baseUrl, email, password) {
  const res = await apiRequest(baseUrl, "/auth/login", {
    method: "POST",
    body: { email, password },
  });
  if (res.status !== 200 || !res.setCookie) {
    throw new Error(`Login failed for ${email}: status ${res.status}`);
  }
  return res.setCookie.split(";")[0];
}
