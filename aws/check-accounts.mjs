// Local integration check. Use a disposable, initially empty drive.
import assert from "node:assert/strict";
const base = process.argv[2] || "http://127.0.0.1:4173";
if (new URL(base).hostname !== "127.0.0.1")
  throw new Error("This check needs a local temporary database.");
const id = crypto.randomUUID().slice(0, 8);
const password = crypto.randomUUID();
async function request(path, user = {}, data, status = 200) {
  const result = await fetch(base + path, {
    method: data ? "POST" : "GET",
    headers: { "content-type": "application/json", cookie: user.cookie || "" },
    body: data ? JSON.stringify(data) : undefined,
  });
  const json = await result.json();
  assert.equal(result.status, status, JSON.stringify(json.error || path));
  const cookie = result.headers.get("set-cookie");
  if (cookie) user.cookie = cookie.split(";")[0];
  return json;
}
const session = (user, data, status) =>
  request("/api/session", user, data, status);
async function create(role, name, area) {
  const username = role + id + crypto.randomUUID().slice(0, 6);
  const user = { username };
  const { member } = await session(user, {
    op: "register",
    username,
    password,
    name,
    area,
    role,
  });
  assert.equal(member.role, role);
  return Object.assign(user, member);
}
const drive = async (u, a, status) =>
  (
    await request(
      "/api/drive?drive=team",
      u,
      a ? { key: crypto.randomUUID(), actor: "Asha Verma", ...a } : undefined,
      status,
    )
  ).data;
await drive({}, undefined, 401);
const college = await create("Collection", "College reception", "Civil Lines");
const shelter = await create("Shelter", "Night shelter", "Kashmere Gate");
const wrong = await create("Shelter", "South shelter", "Saket");
const asha = await create("Volunteer", "Asha", "Civil Lines");
const ravi = await create("Volunteer", "Ravi", "Civil Lines");
await session(
  asha,
  { op: "login", username: asha.username, password: crypto.randomUUID() },
  401,
);
await session(asha, { op: "logout" });
await drive(asha, undefined, 401);
await session(asha, { op: "login", username: asha.username, password });
const before = await drive(asha);
const stale = await fetch(base + "/api/drive?drive=team", {
  headers: { cookie: asha.cookie, "x-member-id": ravi.id },
});
assert.equal(stale.status, 401);
assert.equal(
  before.bags.length,
  0,
  "Start the server with a new empty BLANKET_DB for this check.",
);
await drive(asha, { op: "list", kind: "Blankets", qty: 6 }, 403);
const [n] = (await drive(shelter, { op: "request", kind: "Blankets", qty: 10 }))
  .needs;
const [b] = (await drive(college, { op: "list", kind: "Blankets", qty: 6 }))
  .bags;
const claim = {
  id: b.id,
  op: "claim",
  plan: JSON.stringify([{ id: n.id, qty: 6 }]),
};
const reserved = await drive(asha, claim);
assert.equal(reserved.bags[0].owner, "Asha");
assert.equal(reserved.bags[0].pickupCode, undefined);
await drive(ravi, claim, 409);
const pickupCode = (await drive(college)).bags[0].pickupCode;
assert.match(pickupCode, /^\d{6}$/);
const pickup = { op: "pickup", id: b.id, code: pickupCode };
await drive(ravi, pickup, 403);
await drive(asha, { ...pickup, code: "000000" }, 403);
const carried = await drive(asha, pickup);
const dropCode = carried.bags[0].receiptCodes[n.id];
assert.match(dropCode, /^\d{6}$/);
assert.equal((await drive(ravi)).bags[0].receiptCodes, undefined);
assert.equal((await drive(shelter)).bags[0].receiptCodes, undefined);
assert.equal((await drive(college)).bags[0].pickupCode, undefined);
await drive(asha, pickup, 409);
const direct = { op: "direct", id: n.id, qty: 4 };
await drive(wrong, direct, 403);
const d = await drive(shelter, direct);
assert.deepEqual(
  [
    d.needs[0].received,
    d.bags[0].stops[0].qty,
    d.needs[0].target - d.needs[0].received - d.bags[0].stops[0].qty,
  ],
  [4, 6, 0],
);
assert.equal(d.bags[0].phase, "transit");
const confirm = { op: "receive", id: b.id, qty: 6, stop: n.id, code: dropCode };
await drive(wrong, confirm, 403);
await drive(shelter, { ...confirm, code: "000000" }, 403);
const finished = await drive(shelter, confirm);
assert.equal(finished.needs[0].received, 10);
assert.equal(finished.bags[0].phase, "delivered");
await drive(shelter, confirm, 409);
assert.equal((await drive(asha)).bags[0].receiptCodes, undefined);
console.log(
  "Passed five account checks, including sign-in, sign-out, wrong role, cross-shelter and cross-volunteer actions, hidden codes, invalid codes, replay protection and the 4 + 6 = 10 handover.",
);

// A second run exercises an acknowledged diversion and a partial return.
const [first] = (
  await drive(shelter, {
    op: "request",
    kind: "Jackets",
    qty: 10,
    urgent: true,
  })
).needs;
const [second] = (
  await drive(wrong, { op: "request", kind: "Jackets", qty: 4 })
).needs;
const [pack] = (await drive(college, { op: "list", kind: "Jackets", qty: 6 }))
  .bags;
await drive(asha, {
  op: "claim",
  id: pack.id,
  plan: JSON.stringify([{ id: first.id, qty: 6 }]),
});
const pin = (await drive(college)).bags[0].pickupCode;
await drive(asha, { op: "pickup", id: pack.id, code: pin });
await drive(shelter, { op: "direct", id: first.id, qty: 8 });
const revised = (await drive(asha)).bags[0];
assert.equal(revised.changed, true);
assert.equal(revised.receiptCodes, undefined);
assert.deepEqual(revised.stops, [
  { id: first.id, qty: 2 },
  { id: second.id, qty: 4 },
]);
const [split] = (
  await drive(asha, {
    op: "ack",
    id: pack.id,
    plan: JSON.stringify(revised.stops),
  })
).bags;
assert.equal(Object.keys(split.receiptCodes).length, 2);
await drive(shelter, {
  op: "receive",
  id: pack.id,
  stop: first.id,
  qty: 2,
  code: split.receiptCodes[first.id],
});
await drive(wrong, { op: "direct", id: second.id, qty: 4 });
await drive(asha, { op: "ack", id: pack.id, plan: "[]" });
const returned = await drive(asha, { op: "return", id: pack.id, qty: 4 });
const jackets = returned.bags.filter((b) => b.kind === "Jackets");
assert.equal(jackets.find((b) => b.phase === "delivered").delivered, 2);
assert.equal(jackets.find((b) => b.phase === "available").qty, 4);
console.log(
  "Passed a two-shelter diversion, per-stop codes, a second change of need and a partial return with delivery history intact.",
);
