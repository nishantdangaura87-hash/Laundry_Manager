import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeNepalMobile,
  normalizePhoneKey,
  validateCustomer,
} from "../../src/utils/validator.js";

describe("normalizePhoneKey", () => {
  it("strips formatting and +977 prefix from 10-digit Nepali numbers", () => {
    assert.equal(normalizePhoneKey("+977 984-123-4567"), "9841234567");
    assert.equal(normalizePhoneKey("98 011 22334"), "9801122334");
  });

  it("handles empty or non-string inputs safely", () => {
    assert.equal(normalizePhoneKey(""), "");
    assert.equal(normalizePhoneKey("   "), "");
    assert.equal(normalizePhoneKey(null), "");
  });
});

describe("normalizeNepalMobile", () => {
  it("accepts 10-digit mobiles starting with 96, 97, or 98", () => {
    assert.equal(normalizeNepalMobile("9611223344"), "9611223344");
    assert.equal(normalizeNepalMobile("9701234567"), "9701234567");
    assert.equal(normalizeNepalMobile("9841234567"), "9841234567");
  });

  it("allows spaces, hyphens, and +977 prefix", () => {
    assert.equal(normalizeNepalMobile("+977 984-123-4567"), "9841234567");
    assert.equal(normalizeNepalMobile("+9779766573361"), "9766573361");
    assert.equal(normalizeNepalMobile("98 4123 4567"), "9841234567");
  });

  it("rejects invalid prefixes, lengths, and non-mobile characters", () => {
    assert.equal(normalizeNepalMobile("9511223344"), null);
    assert.equal(normalizeNepalMobile("98412345"), null);
    assert.equal(normalizeNepalMobile("98412345678"), null);
    assert.equal(normalizeNepalMobile("98412abc67"), null);
    assert.equal(normalizeNepalMobile("014412345"), null);
  });
});

describe("validateCustomer", () => {
  it("requires non-empty customer name and distinguishes 1-character names", () => {
    assert.equal(
      validateCustomer({ full_name: "", phone: "9841234567" }),
      "Customer name is required",
    );
    assert.equal(
      validateCustomer({ full_name: "   ", phone: "9841234567" }),
      "Customer name is required",
    );
    assert.equal(
      validateCustomer({ full_name: "A", phone: "9841234567" }),
      "Customer name must be at least 2 characters",
    );
  });

  it("validates Nepali mobile format unless skipPhoneFormatCheck is true", () => {
    assert.match(
      validateCustomer({ full_name: "Sita Rai", phone: "12345" }),
      /10-digit Nepali mobile/,
    );
    assert.equal(
      validateCustomer(
        { full_name: "Legacy Customer", phone: "014412345" },
        { skipPhoneFormatCheck: true },
      ),
      null,
    );
    assert.equal(
      validateCustomer({
        full_name: "Sita Rai",
        phone: "+977 984-123-4567",
        address: "Pokhara",
      }),
      null,
    );
  });
});
