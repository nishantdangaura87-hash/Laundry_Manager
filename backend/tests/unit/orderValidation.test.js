import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import {
  isValidDateString,
  todayDateString,
  validateClothingType,
  validateOrderCreate,
  validateOrderItems,
  validateOrderStatus,
} from "../../src/utils/validator.js";

describe("todayDateString (Asia/Kathmandu)", () => {
  afterEach(() => {
    mock.timers.reset();
  });

  it("crosses calendar day at 18:15 UTC (00:00 Asia/Kathmandu)", () => {
    mock.timers.enable({
      apis: ["Date"],
      now: Date.parse("2026-12-24T18:14:59.000Z"),
    });
    assert.equal(todayDateString(), "2026-12-24");

    mock.timers.setTime(Date.parse("2026-12-24T18:15:00.000Z"));
    assert.equal(todayDateString(), "2026-12-25");
  });
});

describe("isValidDateString", () => {
  it("accepts valid YYYY-MM-DD dates and rejects invalid calendar dates", () => {
    assert.equal(isValidDateString("2026-12-24"), true);
    assert.equal(isValidDateString("2024-02-29"), true);
    assert.equal(isValidDateString("2026-02-29"), false);
    assert.equal(isValidDateString("2026-13-01"), false);
    assert.equal(isValidDateString("24-12-2026"), false);
  });
});

describe("validateOrderItems", () => {
  it("requires non-empty array of valid clothing items with positive integer quantities", () => {
    assert.equal(
      validateOrderItems([]),
      "Order must contain at least one clothing item",
    );
    assert.match(
      validateOrderItems([{ type_id: 0, quantity: 1 }]),
      /positive integer type_id/,
    );
    assert.match(
      validateOrderItems([{ type_id: 1, quantity: 0 }]),
      /quantity greater than 0/,
    );
    assert.match(
      validateOrderItems([{ type_id: 1, quantity: 1.5 }]),
      /quantity greater than 0/,
    );
    assert.equal(
      validateOrderItems([
        { type_id: 1, quantity: 2, colour: "Blue", notes: "Iron" },
      ]),
      null,
    );
  });
});

describe("validateOrderCreate", () => {
  afterEach(() => {
    mock.timers.reset();
  });

  it("rejects collection_date earlier than order_date", () => {
    assert.equal(
      validateOrderCreate({
        customer_name: "Sita Rai",
        phone: "9841234567",
        order_date: "2026-12-25",
        collection_date: "2026-12-24",
        items: [{ type_id: 1, quantity: 2 }],
      }),
      "collection_date cannot be earlier than order_date",
    );
  });

  it("defaults order_date using Asia/Kathmandu midnight boundary (18:15 UTC)", () => {
    mock.timers.enable({
      apis: ["Date"],
      now: Date.parse("2026-12-24T18:15:00.000Z"),
    });
    assert.equal(
      validateOrderCreate({
        customer_name: "Sita Rai",
        phone: "9841234567",
        collection_date: "2026-12-24",
        items: [{ type_id: 1, quantity: 1 }],
      }),
      "collection_date cannot be earlier than order_date",
    );
    assert.equal(
      validateOrderCreate({
        customer_name: "Sita Rai",
        phone: "9841234567",
        collection_date: "2026-12-25",
        items: [{ type_id: 1, quantity: 1 }],
      }),
      null,
    );
  });
});

describe("validateOrderStatus and validateClothingType", () => {
  it("accepts only Received, Washing, Ready, and Collected (never Overdue)", () => {
    for (const status of ["Received", "Washing", "Ready", "Collected"]) {
      assert.equal(validateOrderStatus(status), null);
    }
    assert.match(validateOrderStatus("Overdue"), /Status must be one of/);
  });

  it("requires positive price_per_item greater than 0", () => {
    assert.match(
      validateClothingType({ type_name: "Coat", price_per_item: 0 }),
      /greater than 0/,
    );
    assert.match(
      validateClothingType({ type_name: "Coat", price_per_item: -10 }),
      /greater than 0/,
    );
    assert.equal(
      validateClothingType({ type_name: "Coat", price_per_item: 200 }),
      null,
    );
  });
});
