import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  apiRequest,
  loginAs,
  resetTestTables,
  seedTestUsers,
  startTestServer,
} from "../helpers/testDb.js";

function getKathmanduISO(offsetDays = 0) {
  const date = new Date(Date.now() + offsetDays * 86400000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kathmandu",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

describe("order lifecycle, price history, Today's Summary, and Owner-only delete", () => {
  let ctx;
  let ownerCookie;
  let staffCookie;

  before(async () => {
    ctx = await startTestServer();
    await resetTestTables(ctx.pool);
    const { owner, staff, password } = await seedTestUsers(ctx.pool);
    ownerCookie = await loginAs(ctx.baseUrl, owner.email, password);
    staffCookie = await loginAs(ctx.baseUrl, staff.email, password);
  });

  after(async () => {
    if (ctx) {
      await ctx.close();
    }
  });

  it("tracks status lifecycle, actual collection date, revert clearing, and Today's Summary", async () => {
    const todayKtm = getKathmanduISO(0);
    const typesRes = await apiRequest(ctx.baseUrl, "/clothing-types", {
      cookie: staffCookie,
    });
    const shirt = typesRes.data.clothingTypes.find((t) => t.type_name === "Shirt");
    const pant = typesRes.data.clothingTypes.find((t) => t.type_name === "Pant");

    const created = await apiRequest(ctx.baseUrl, "/orders", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customer_name: "Asha Tamang",
        phone: "9841001122",
        order_date: todayKtm,
        collection_date: todayKtm,
        items: [
          { type_id: shirt.type_id, quantity: 2, colour: "White", notes: "Iron" },
          { type_id: pant.type_id, quantity: 1, colour: "Navy", notes: "" },
        ],
      },
    });
    assert.equal(created.status, 201);
    const orderId = created.data.order.order_id;
    const expectedTotal = shirt.price_per_item * 2 + pant.price_per_item;
    assert.equal(created.data.order.total_amount, expectedTotal);
    assert.equal(created.data.order.status, "Received");

    const washing = await apiRequest(ctx.baseUrl, `/orders/${orderId}/status`, {
      method: "PATCH",
      cookie: staffCookie,
      body: { status: "Washing" },
    });
    assert.equal(washing.data.order.status, "Washing");

    const ready = await apiRequest(ctx.baseUrl, `/orders/${orderId}/status`, {
      method: "PATCH",
      cookie: staffCookie,
      body: { status: "Ready" },
    });
    assert.equal(ready.data.order.status, "Ready");

    const queue = await apiRequest(ctx.baseUrl, "/orders/collection", {
      cookie: staffCookie,
    });
    assert.ok(queue.data.orders.some((o) => o.order_id === orderId));

    const collected = await apiRequest(ctx.baseUrl, `/orders/${orderId}/collect`, {
      method: "PATCH",
      cookie: staffCookie,
    });
    assert.equal(collected.data.order.status, "Collected");
    assert.equal(collected.data.order.actual_collection_date, todayKtm);
    assert.equal(collected.data.order.is_overdue, false);

    const dashAfterCollect = await apiRequest(ctx.baseUrl, "/dashboard", {
      cookie: staffCookie,
    });
    assert.equal(dashAfterCollect.data.summary.collectedTodayCount, 1);
    assert.equal(dashAfterCollect.data.summary.collectedTodayRevenue, expectedTotal);

    const reverted = await apiRequest(ctx.baseUrl, `/orders/${orderId}/status`, {
      method: "PATCH",
      cookie: staffCookie,
      body: { status: "Ready" },
    });
    assert.equal(reverted.data.order.status, "Ready");
    assert.equal(reverted.data.order.collected_at, null);
    assert.equal(reverted.data.order.actual_collection_date, null);
  });

  it("preserves historical item prices on existing orders when clothing prices change", async () => {
    const todayKtm = getKathmanduISO(0);
    const typesRes = await apiRequest(ctx.baseUrl, "/clothing-types", {
      cookie: ownerCookie,
    });
    const shirt = typesRes.data.clothingTypes.find((t) => t.type_name === "Shirt");
    const oldPrice = shirt.price_per_item;

    const oldOrderRes = await apiRequest(ctx.baseUrl, "/orders", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customer_name: "Bikram Rana",
        phone: "9851002233",
        order_date: todayKtm,
        collection_date: todayKtm,
        items: [{ type_id: shirt.type_id, quantity: 1 }],
      },
    });
    assert.equal(oldOrderRes.status, 201);
    const oldOrderId = oldOrderRes.data.order.order_id;

    const priceUpdate = await apiRequest(
      ctx.baseUrl,
      `/clothing-types/${shirt.type_id}`,
      {
        method: "PUT",
        cookie: ownerCookie,
        body: { price_per_item: oldPrice + 35 },
      },
    );
    assert.equal(priceUpdate.status, 200);

    const reloadedOldOrder = await apiRequest(ctx.baseUrl, `/orders/${oldOrderId}`, {
      cookie: staffCookie,
    });
    assert.equal(reloadedOldOrder.data.order.total_amount, oldPrice);
    assert.equal(reloadedOldOrder.data.order.items[0].unit_price, oldPrice);

    const newOrderRes = await apiRequest(ctx.baseUrl, "/orders", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customer_name: "Bikram Rana",
        phone: "9851002233",
        order_date: todayKtm,
        collection_date: todayKtm,
        items: [{ type_id: shirt.type_id, quantity: 1 }],
      },
    });
    assert.equal(newOrderRes.status, 201);
    assert.equal(newOrderRes.data.order.total_amount, oldPrice + 35);
  });

  it("enforces Owner-only order deletion and overdue flag filtering", async () => {
    const pastOrderDate = getKathmanduISO(-3);
    const pastDueDate = getKathmanduISO(-1);

    const typesRes = await apiRequest(ctx.baseUrl, "/clothing-types", {
      cookie: staffCookie,
    });
    const shirt = typesRes.data.clothingTypes[0];

    const overdueOrder = await apiRequest(ctx.baseUrl, "/orders", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customer_name: "Late Customer",
        phone: "9701003344",
        order_date: pastOrderDate,
        collection_date: pastDueDate,
        items: [{ type_id: shirt.type_id, quantity: 1 }],
      },
    });
    assert.equal(overdueOrder.status, 201);
    assert.equal(overdueOrder.data.order.status, "Received");
    assert.equal(overdueOrder.data.order.is_overdue, true);

    const overdueRes = await apiRequest(ctx.baseUrl, "/orders?overdue=true", {
      cookie: staffCookie,
    });
    assert.ok(
      overdueRes.data.orders.some(
        (o) => o.order_id === overdueOrder.data.order.order_id,
      ),
    );

    const staffDelete = await apiRequest(
      ctx.baseUrl,
      `/orders/${overdueOrder.data.order.order_id}`,
      { method: "DELETE", cookie: staffCookie },
    );
    assert.equal(staffDelete.status, 403);

    const ownerDelete = await apiRequest(
      ctx.baseUrl,
      `/orders/${overdueOrder.data.order.order_id}`,
      { method: "DELETE", cookie: ownerCookie },
    );
    assert.equal(ownerDelete.status, 200);
  });
});
