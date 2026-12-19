import assert from "node:assert/strict";
import test from "node:test";
import { seed, sortPickups } from "./drive.ts";

test("shortest-distance sorting measures from the volunteer to each pickup", () => {
  const drive = seed();
  const blankets = drive.bags.filter(
    (bag) => bag.kind === "Blankets" && bag.phase === "available",
  );

  const sorted = sortPickups(drive, blankets, "Lajpat Nagar", "Shortest distance");

  assert.equal(sorted[0].id, "b4");
});

test("suggested sorting prioritizes urgent demand before a closer regular pickup", () => {
  const drive = seed();
  drive.needs.find((need) => need.id === "n2").urgent = false;
  drive.needs.find((need) => need.id === "n4").urgent = false;
  const candidates = drive.bags.filter(
    (bag) => ["b1", "b2"].includes(bag.id) && bag.phase === "available",
  );

  const sorted = sortPickups(drive, candidates, "Connaught Place", "Suggested");

  assert.equal(sorted[0].id, "b1");
});

test("sorting does not mutate the caller's pickup list", () => {
  const drive = seed();
  const candidates = drive.bags.filter((bag) => bag.phase === "available");
  const original = candidates.map((bag) => bag.id);

  sortPickups(drive, candidates, "Lajpat Nagar", "Shortest distance");

  assert.deepEqual(
    candidates.map((bag) => bag.id),
    original,
  );
});
