import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { authorize } from "../../src/middleware/authMiddleware.js";
import orderRoutes from "../../src/routes/orderRoutes.js";
import { AppError } from "../../src/utils/AppError.js";

describe("authorize middleware", () => {
  it("allows requests whose req.userRole matches allowedRoles", () => {
    const ownerOnly = authorize("owner");
    let nextCalled = false;

    ownerOnly({ userRole: "owner" }, {}, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, true);
  });

  it("throws 403 AppError when req.userRole is staff or missing", () => {
    const ownerOnly = authorize("owner");

    assert.throws(
      () => ownerOnly({ userRole: "staff" }, {}, () => {}),
      (err) => err instanceof AppError && err.status === 403,
    );
    assert.throws(
      () => ownerOnly({}, {}, () => {}),
      (err) => err instanceof AppError && err.status === 403,
    );
  });
});

describe("orderRoutes DELETE /:id RBAC", () => {
  const deleteLayer = orderRoutes.stack.find(
    (layer) => layer.route?.path === "/:id" && layer.route?.methods?.delete,
  );

  it("registers DELETE /:id route with authorization middleware before removeOrder", () => {
    assert.ok(deleteLayer, "DELETE /:id route should exist on orderRoutes");
    assert.ok(
      deleteLayer.route.stack.length >= 2,
      "DELETE /:id should include authorize middleware before controller",
    );
  });

  it("rejects staff and allows owner through DELETE /:id guard middleware", () => {
    const guard = deleteLayer.route.stack[0].handle;

    assert.throws(
      () => guard({ userRole: "staff" }, {}, () => {}),
      (err) => err instanceof AppError && err.status === 403,
    );

    let ownerAllowed = false;
    guard({ userRole: "owner" }, {}, () => {
      ownerAllowed = true;
    });
    assert.equal(ownerAllowed, true);
  });
});
