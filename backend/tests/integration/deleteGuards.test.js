import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  apiRequest,
  loginAs,
  resetTestTables,
  seedTestUsers,
  startTestServer,
} from "../helpers/testDb.js";

describe("customer and clothing type delete guards & duplicate phone checks", () => {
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

  it("blocks duplicate customer phone numbers unless confirmed", async () => {
    const created = await apiRequest(ctx.baseUrl, "/customers", {
      method: "POST",
      cookie: staffCookie,
      body: {
        full_name: "Sita Gurung",
        phone: "+977 984-112-2334",
        address: "Pokhara",
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.customer.phone, "9841122334");

    const duplicate = await apiRequest(ctx.baseUrl, "/customers", {
      method: "POST",
      cookie: staffCookie,
      body: {
        full_name: "Other Person",
        phone: "9841122334",
      },
    });
    assert.equal(duplicate.status, 409);
    assert.equal(duplicate.data.conflict?.type, "PHONE_EXISTS");
  });

  it("blocks deleting customers with orders and allows deleting unused customers", async () => {
    const custWithOrder = await apiRequest(ctx.baseUrl, "/customers", {
      method: "POST",
      cookie: staffCookie,
      body: { full_name: "Order Customer", phone: "9801112233" },
    });
    assert.equal(custWithOrder.status, 201);
    const custId = custWithOrder.data.customer.customer_id;

    const custUnused = await apiRequest(ctx.baseUrl, "/customers", {
      method: "POST",
      cookie: staffCookie,
      body: { full_name: "Unused Customer", phone: "9601112233" },
    });
    assert.equal(custUnused.status, 201);

    const typesRes = await apiRequest(ctx.baseUrl, "/clothing-types", {
      cookie: staffCookie,
    });
    const shirt = typesRes.data.clothingTypes[0];

    const todayKtm = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kathmandu",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());

    const orderRes = await apiRequest(ctx.baseUrl, "/orders", {
      method: "POST",
      cookie: staffCookie,
      body: {
        customer_id: custId,
        order_date: todayKtm,
        collection_date: todayKtm,
        items: [{ type_id: shirt.type_id, quantity: 1 }],
      },
    });
    assert.equal(orderRes.status, 201);

    const blockedDelete = await apiRequest(
      ctx.baseUrl,
      `/customers/${custId}`,
      {
        method: "DELETE",
        cookie: staffCookie,
      },
    );
    assert.equal(blockedDelete.status, 409);
    assert.match(blockedDelete.data.message, /existing order/i);

    const allowedDelete = await apiRequest(
      ctx.baseUrl,
      `/customers/${custUnused.data.customer.customer_id}`,
      {
        method: "DELETE",
        cookie: staffCookie,
      },
    );
    assert.equal(allowedDelete.status, 200);
  });

  it("blocks deleting clothing types used in orders and allows deleting unused ones", async () => {
    const typesRes = await apiRequest(ctx.baseUrl, "/clothing-types", {
      cookie: ownerCookie,
    });
    const usedType = typesRes.data.clothingTypes[0];

    const blockedDelete = await apiRequest(
      ctx.baseUrl,
      `/clothing-types/${usedType.type_id}`,
      {
        method: "DELETE",
        cookie: ownerCookie,
      },
    );
    assert.equal(blockedDelete.status, 409);
    assert.match(blockedDelete.data.message, /used in/i);

    const createdType = await apiRequest(ctx.baseUrl, "/clothing-types", {
      method: "POST",
      cookie: ownerCookie,
      body: { type_name: "Test Scarf", price_per_item: 45 },
    });
    assert.equal(createdType.status, 201);

    const deletedType = await apiRequest(
      ctx.baseUrl,
      `/clothing-types/${createdType.data.clothingType.type_id}`,
      {
        method: "DELETE",
        cookie: ownerCookie,
      },
    );
    assert.equal(deletedType.status, 200);
  });
});
