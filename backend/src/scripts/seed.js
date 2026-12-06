import bcrypt from "bcryptjs";
import pool from "../config/db.js";
import { initDb } from "../config/initDb.js";
import { findByEmail, createUser } from "../models/userModel.js";
import { findAllClothingTypes } from "../models/clothingTypeModel.js";
import { createOrderWithItems } from "../models/orderModel.js";

function offsetDate(daysFromToday) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + daysFromToday);
  return date.toISOString().slice(0, 10);
}

async function ensureSeedUser({ name, email, password, role, shift }) {
  const existing = await findByEmail(email);
  if (existing) return existing;
  const hash = await bcrypt.hash(password, 10);
  return createUser(name, email, hash, role, shift);
}

async function seed() {
  try {
    await initDb();

    const owner = await ensureSeedUser({
      name: "Nishant Dangaura",
      email: "owner@laundrymanager.com",
      password: "password123",
      role: "owner",
      shift: "Full Day",
    });

    const staff = await ensureSeedUser({
      name: "Bikash Shrestha",
      email: "bikash@laundrymanager.com",
      password: "password123",
      role: "staff",
      shift: "Morning",
    });

    const existingOrders = await pool.query(
      "SELECT COUNT(*)::INT AS count FROM laundry_orders",
    );
    if (existingOrders.rows[0].count > 0) {
      console.log("Orders already exist; skipping sample order seed.");
      return;
    }

    const types = await findAllClothingTypes();
    const typeByName = new Map(types.map((t) => [t.type_name, t.type_id]));

    const sampleOrders = [
      {
        customerPayload: {
          full_name: "Ramesh Thapa",
          phone: "9851023456",
          address: "Thamel, Ward 29",
        },
        order_date: offsetDate(-2),
        collection_date: offsetDate(0),
        rack_location: "Rack: C-05",
        targetStatus: "Ready",
        items: [
          { type_id: typeByName.get("Shirt"), quantity: 3, colour: "White", notes: "Wash & iron" },
          { type_id: typeByName.get("Pant"), quantity: 2, colour: "Navy", notes: "Crease press" },
        ],
      },
      {
        customerPayload: {
          full_name: "Sita Adhikari",
          phone: "9841876543",
          address: "Lainchaur",
        },
        order_date: offsetDate(-1),
        collection_date: offsetDate(1),
        rack_location: "Rack: A-02",
        targetStatus: "Washing",
        items: [
          { type_id: typeByName.get("Kurta / Sari"), quantity: 2, colour: "Red", notes: "Gentle cycle" },
          { type_id: typeByName.get("Bed Sheet"), quantity: 2, colour: "Cream", notes: "Normal wash" },
        ],
      },
      {
        customerPayload: {
          full_name: "Ankit Sharma",
          phone: "9813245678",
          address: "Naxal",
        },
        order_date: offsetDate(0),
        collection_date: offsetDate(2),
        rack_location: "",
        targetStatus: "Received",
        items: [
          { type_id: typeByName.get("Shirt"), quantity: 2, colour: "Light Blue", notes: "Normal wash & iron" },
          { type_id: typeByName.get("Pant"), quantity: 1, colour: "Black", notes: "Crease press" },
        ],
      },
      {
        customerPayload: {
          full_name: "Pooja Gurung",
          phone: "9860123987",
          address: "Paknajol",
        },
        order_date: offsetDate(-4),
        collection_date: offsetDate(-2),
        rack_location: "Rack: A-11",
        targetStatus: "Ready",
        items: [
          { type_id: typeByName.get("Jacket"), quantity: 2, colour: "Olive", notes: "Wash & fold" },
          { type_id: typeByName.get("T-Shirt"), quantity: 3, colour: "Mixed", notes: "Cold wash" },
        ],
      },
      {
        customerPayload: {
          full_name: "Bikram Tamang",
          phone: "9841987654",
          address: "Samakhusi",
        },
        order_date: offsetDate(-5),
        collection_date: offsetDate(-3),
        rack_location: "Rack: B-02",
        targetStatus: "Ready",
        items: [
          { type_id: typeByName.get("Suit (2-Piece)"), quantity: 1, colour: "Charcoal", notes: "Dry clean" },
          { type_id: typeByName.get("Coat / Blazer"), quantity: 1, colour: "Black", notes: "Steam press" },
        ],
      },
      {
        customerPayload: {
          full_name: "Binod Maharjan",
          phone: "9841009988",
          address: "Patan",
        },
        order_date: offsetDate(-3),
        collection_date: offsetDate(-1),
        rack_location: "Rack: D-01",
        targetStatus: "Collected",
        items: [
          { type_id: typeByName.get("Blanket"), quantity: 1, colour: "Grey", notes: "Heavy wash" },
          { type_id: typeByName.get("T-Shirt"), quantity: 1, colour: "White", notes: "Normal wash" },
        ],
      },
    ];

    for (const sample of sampleOrders) {
      const created = await createOrderWithItems({
        customerPayload: sample.customerPayload,
        created_by: staff.id,
        order_date: sample.order_date,
        collection_date: sample.collection_date,
        rack_location: sample.rack_location,
        items: sample.items,
      });

      if (sample.targetStatus !== "Received") {
        await pool.query(
          `UPDATE laundry_orders
           SET status = $1::VARCHAR,
               collected_at = CASE WHEN $1::VARCHAR = 'Collected' THEN NOW() ELSE NULL END
           WHERE order_id = $2`,
          [sample.targetStatus, created.order_id],
        );
      }
    }

    console.log("Seed completed.");
    console.log(`Owner login: ${owner.email} / password123`);
    console.log(`Staff login: ${staff.email} / password123`);
  } finally {
    await pool.end();
  }
}

seed();
