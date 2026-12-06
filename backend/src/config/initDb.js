import { ensureDatabase, testConnection } from "./db.js";
import { createUsersTable } from "../models/userModel.js";
import { createCustomersTable } from "../models/customerModel.js";
import {
  createClothingTypesTable,
  seedDefaultClothingTypes,
} from "../models/clothingTypeModel.js";
import {
  createLaundryOrdersTable,
  createOrderItemsTable,
} from "../models/orderModel.js";

export async function initDb() {
  await ensureDatabase();
  await testConnection();
  await createUsersTable();
  await createCustomersTable();
  await createClothingTypesTable();
  await seedDefaultClothingTypes();
  await createLaundryOrdersTable();
  await createOrderItemsTable();
}
