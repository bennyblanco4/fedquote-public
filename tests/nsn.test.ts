import { test } from "node:test";
import assert from "node:assert/strict";
import { parseNsn } from "../lib/nsn";
import { isCage } from "../lib/cage";

test("parseNsn splits an NSN with or without dashes", () => {
  for (const input of ["5310-01-628-0025", "5310016280025", " 5310 01 628 0025 "]) {
    assert.deepEqual(parseNsn(input), {
      nsn: "5310-01-628-0025",
      fsc: "5310",
      group: "53",
      ncb: "01",
      niin: "01-628-0025",
      country: "United States",
    });
  }
});

test("parseNsn names known countries and leaves others unnamed", () => {
  assert.equal(parseNsn("5310-99-123-4567")?.country, "United Kingdom");
  assert.equal(parseNsn("5310-77-123-4567")?.country, null);
});

test("parseNsn rejects anything that isn't 13 digits", () => {
  for (const input of ["", "5310-01-628-002", "5310-01-628-00255", "ABCD-01-628-0025"])
    assert.equal(parseNsn(input), null);
});

test("isCage accepts five letters and digits", () => {
  assert.ok(isCage("1ABC2"));
  assert.ok(!isCage("1abc2"));
  assert.ok(!isCage("1ABC"));
  assert.ok(!isCage("1AB-2"));
});
