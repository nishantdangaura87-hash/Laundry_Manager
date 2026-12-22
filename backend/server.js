import "dotenv/config";
import path from "node:path";
import express from "express";
import cookieParser from "cookie-parser";
import { initDb } from "./src/config/initDb.js";
import { UPLOAD_ROOT } from "./src/config/path.js";
import { corsMiddleware } from "./src/middleware/cors.js";
import { logger } from "./src/middleware/logger.js";
import { authorize, protect } from "./src/middleware/authMiddleware.js";
import { notFound } from "./src/middleware/notFound.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
import authRoutes from "./src/routes/authRoutes.js";
import customerRoutes from "./src/routes/customerRoutes.js";
import clothingTypeRoutes from "./src/routes/clothingTypeRoutes.js";
import orderRoutes from "./src/routes/orderRoutes.js";
import dashboardRoutes from "./src/routes/dashboardRoutes.js";
import profileRoutes from "./src/routes/profileRoutes.js";
import adminUserRoutes from "./src/routes/adminUserRoutes.js";

const app = express();
const PORT = Number(process.env.PORT) || 8000;

app.use(corsMiddleware);
app.use(express.json());
app.use(cookieParser());
app.use(logger);
app.use(
  "/uploads/avatars",
  express.static(path.join(UPLOAD_ROOT, "avatars"), { maxAge: "7d" }),
);
app.use(
  "/uploads/documents",
  express.static(path.join(UPLOAD_ROOT, "documents"), { maxAge: "7d" }),
);

app.get("/", (req, res) => {
  res.send("Laundry Manager backend says hello");
});

app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    service: "laundry-manager-backend",
    message: "Server is healthy",
  });
});

app.get("/api/about", (req, res) => {
  res.json({
    project: "Laundry Manager: Laundry Order and Collection Management System",
    version: "v1.2.0",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/profile", protect, profileRoutes);
app.use("/api/admin/users", protect, authorize("owner"), adminUserRoutes);
app.use("/api/customers", protect, customerRoutes);
app.use("/api/clothing-types", clothingTypeRoutes);
app.use("/api/orders", protect, orderRoutes);
app.use("/api/dashboard", protect, dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Laundry Manager server running on ${PORT}`);
    });
  } catch (error) {
    console.error("Could not start the server", error.message);
    process.exit(1);
  }
}

start();
