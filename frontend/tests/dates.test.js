import { afterEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import {
  addDaysToDateISO,
  extractDateISO,
  formatCalendarDate,
  getDaysOverdue,
  getKathmanduTodayISO,
  isKathmanduToday,
} from "../src/utils/dates.js";

describe("Asia/Kathmandu midnight date boundary (18:15 UTC)", () => {
  afterEach(() => {
    mock.timers.reset();
  });

  it("switches Kathmandu date at exactly 18:15:00 UTC", () => {
    mock.timers.enable({
      apis: ["Date"],
      now: Date.parse("2026-12-24T18:14:59.000Z"),
    });
    assert.equal(getKathmanduTodayISO(), "2026-12-24");
    assert.equal(isKathmanduToday("2026-12-24"), true);
    assert.equal(isKathmanduToday("2026-12-25"), false);

    mock.timers.setTime(Date.parse("2026-12-24T18:15:00.000Z"));
    assert.equal(getKathmanduTodayISO(), "2026-12-25");
    assert.equal(isKathmanduToday("2026-12-24"), false);
    assert.equal(isKathmanduToday("2026-12-25"), true);
  });

  it("marks an uncollected order overdue at 18:15:00 UTC in Kathmandu", () => {
    mock.timers.enable({
      apis: ["Date"],
      now: Date.parse("2026-12-24T18:14:59.000Z"),
    });
    const order = { status: "Ready", collection_date: "2026-12-24" };
    assert.equal(getDaysOverdue(order), 0);

    mock.timers.setTime(Date.parse("2026-12-24T18:15:00.000Z"));
    assert.equal(getDaysOverdue(order), 1);
  });

  it("never marks Collected orders as overdue", () => {
    mock.timers.enable({
      apis: ["Date"],
      now: Date.parse("2026-12-24T18:15:00.000Z"),
    });
    assert.equal(
      getDaysOverdue({ status: "Collected", collection_date: "2026-12-01" }),
      0,
    );
    assert.equal(
      getDaysOverdue({ status: "Washing", collection_date: "2026-12-22" }),
      3,
    );
  });
});

describe("calendar date helpers", () => {
  it("extracts and formats YYYY-MM-DD without timezone day shift", () => {
    assert.equal(extractDateISO("2026-12-08T00:00:00.000Z"), "2026-12-08");
    assert.equal(formatCalendarDate("2026-12-08"), "08 Dec 2026");
    assert.equal(formatCalendarDate(null), "—");
    assert.equal(addDaysToDateISO("2026-12-24", 2), "2026-12-26");
  });
});
