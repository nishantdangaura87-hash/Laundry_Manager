import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeNepalMobile,
  normalizePhoneKey,
  validateCustomerForm,
  validateLogin,
  validateRegister,
} from "../src/utils/validators.js";

describe("frontend Nepali phone helpers", () => {
  it("accepts 96, 97, and 98 10-digit mobiles with spaces, hyphens, or +977", () => {
    assert.equal(normalizeNepalMobile("9612345678"), "9612345678");
    assert.equal(normalizeNepalMobile("9712345678"), "9712345678");
    assert.equal(normalizeNepalMobile("+977 984-123-4567"), "9841234567");
    assert.equal(normalizePhoneKey("+977 984-123-4567"), "9841234567");
  });

  it("rejects invalid prefixes and wrong digit counts", () => {
    assert.equal(normalizeNepalMobile("9512345678"), null);
    assert.equal(normalizeNepalMobile("9812345"), null);
    assert.equal(normalizeNepalMobile("98123456789"), null);
  });
});

describe("validateCustomerForm", () => {
  it("returns distinct messages for empty name vs 1-character name", () => {
    assert.equal(
      validateCustomerForm({ full_name: "", phone: "9841234567" }).full_name,
      "Customer name is required",
    );
    assert.equal(
      validateCustomerForm({ full_name: "  ", phone: "9841234567" }).full_name,
      "Customer name is required",
    );
    assert.equal(
      validateCustomerForm({ full_name: "R", phone: "9841234567" }).full_name,
      "Customer name must be at least 2 characters",
    );
  });

  it("allows unchanged legacy numbers when skipPhoneCheck is true", () => {
    assert.ok(
      validateCustomerForm({ full_name: "Ramesh", phone: "014412345" }).phone,
    );
    assert.deepEqual(
      validateCustomerForm({
        full_name: "Ramesh",
        phone: "014412345",
        skipPhoneCheck: true,
      }),
      {},
    );
  });
});

describe("validateLogin and validateRegister", () => {
  it("validates login email and password", () => {
    assert.equal(
      validateLogin({ email: "bad-email", password: "" }).email,
      "Enter a valid email address",
    );
    assert.deepEqual(
      validateLogin({ email: "staff@example.com", password: "secret" }),
      {},
    );
  });

  it("enforces password length, matching confirmPassword, and Terms acceptance", () => {
    const err = validateRegister({
      name: "B",
      email: "b@example.com",
      password: "short",
      confirmPassword: "other",
      acceptTerms: false,
    });
    assert.ok(err.name);
    assert.ok(err.password);
    assert.ok(err.confirmPassword);
    assert.ok(err.acceptTerms);
  });
});
