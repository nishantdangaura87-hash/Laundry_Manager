import { after, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assertCurrentDatabaseIsTest,
  initTestEnvironment,
  resolveSafeTestDbName,
} from "../helpers/testDb.js";

describe("test database safety guards", () => {
  let activePool;

  after(async () => {
    if (activePool) {
      await activePool.end();
    }
  });

  it("refuses laundry_manager_db and any non-test database name", () => {
    assert.throws(
      () => resolveSafeTestDbName("laundry_manager_db"),
      /Refusing to run database tests/,
    );
    assert.throws(
      () => resolveSafeTestDbName("postgres"),
      /Refusing to run database tests/,
    );
    assert.equal(resolveSafeTestDbName("laundry_manager_test"), "laundry_manager_test");
    assert.equal(
      resolveSafeTestDbName("laundry_manager_test_copy"),
      "laundry_manager_test_copy",
    );
  });

  it("rejects pooled connections whose current_database() is not an allowed test DB", async () => {
    const fakeProdPool = {
      async query() {
        return { rows: [{ db: "laundry_manager_db" }] };
      },
    };
    await assert.rejects(
      () => assertCurrentDatabaseIsTest(fakeProdPool),
      /ABORTED: current_database\(\) is "laundry_manager_db"/,
    );
  });

  it("connects and initializes schema only on an allowed test database", async () => {
    const { pool, dbName } = await initTestEnvironment();
    activePool = pool;
    const verified = await assertCurrentDatabaseIsTest(pool);
    assert.equal(verified, dbName);
    assert.ok(
      verified === "laundry_manager_test" ||
        verified === "laundry_manager_test_copy",
    );
  });
});
