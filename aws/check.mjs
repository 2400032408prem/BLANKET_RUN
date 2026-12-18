import { strict as assert } from "node:assert";
const base = process.argv[2] || "http://127.0.0.1:4173";
const endpoint = base + "/api/drive?drive=";
const volunteers = ["Asha Verma", "Ravi Kumar"];
const shelter = "Shelter desk";
const desk = "Collection desk";
const makeRoom = () => "demo-" + crypto.randomUUID();
async function call(room, action, status = 200) {
  const res = await fetch(
    endpoint + room,
    action
      ? {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ key: crypto.randomUUID(), ...action }),
        }
      : {},
  );
  const json = await res.json();
  assert.equal(res.status, status, JSON.stringify(json).slice(0, 250));
  return json.data;
}
const room = makeRoom();
const plan = JSON.stringify([{ id: "n1", qty: 6 }]);
const claim = (actor) => ({ op: "claim", actor, id: "b1", plan });
await call(room);
const attempts = await Promise.all(
  Array.from({ length: 12 }, (_, i) =>
    fetch(endpoint + room, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        ...claim(volunteers[i % 2]),
        key: crypto.randomUUID(),
      }),
    }),
  ),
);
const codes = attempts.map((r) => r.status);
assert.equal(codes.filter((code) => code === 200).length, 1, codes.join(","));
assert.equal(codes.filter((code) => code === 409).length, 11, codes.join(","));
const winner = (await call(room)).bags[0].owner;
const other = volunteers.find((name) => name !== winner);
const pickup = { op: "pickup", id: "b1", actor: winner };
await call(room, { ...pickup, actor: other }, 403);
await call(room, pickup);
const direct = {
  op: "direct",
  actor: shelter,
  id: "n1",
  qty: 8,
  key: crypto.randomUUID(),
};
const d = await call(room, direct);
assert.deepEqual(d.bags[0].stops, [
  { id: "n1", qty: 2 },
  { id: "n3", qty: 4 },
]);
assert.equal((await call(room, direct)).revision, d.revision);
const receive = { op: "receive", actor: shelter, id: "b1", stop: "n1", qty: 2 };
await call(room, receive, 409);
await call(room, {
  op: "ack",
  id: "b1",
  actor: winner,
  plan: JSON.stringify(d.bags[0].stops),
});
await call(room, { ...receive, actor: winner }, 403);
await call(room, receive);
await call(room, receive, 409);
const final = await call(room, { ...receive, stop: "n3", qty: 4 });
assert.deepEqual(
  final.needs.map((n) => n.received),
  [10, 4],
);
assert.equal(final.bags[0].phase, "delivered");
const second = makeRoom();
await call(second, claim(winner));
await call(second, { op: "release", id: "b1", actor: winner });
await call(second, claim(other));
await call(second, { ...pickup, actor: other });
await call(second, { ...direct, qty: 10 });
await call(second, { ...direct, id: "n3", qty: 4, key: crypto.randomUUID() });
await call(second, { op: "ack", actor: other, id: "b1", plan: "[]" });
const stock = await call(second, {
  op: "return",
  actor: other,
  id: "b1",
  qty: 6,
});
assert.equal(stock.bags[0].phase, "available");
assert.equal(stock.bags[0].qty, 6);
const add = {
  actor: desk,
  op: "list",
  kind: "Jackets",
  area: "Civil Lines",
  name: "Test collection",
  qty: 3,
};
await call(second, { ...add, qty: -1 }, 400);
await call(second, add);
const fresh = await call(second, {
  ...add,
  actor: shelter,
  op: "request",
  name: "Test shelter",
});
assert.equal(fresh.needs[0].kind, "Jackets");
assert.equal(fresh.bags[0].qty, 3);
await call(
  second,
  { op: "adjust", id: fresh.needs[0].id, actor: shelter, qty: 6, revision: 0 },
  409,
);
console.log(
  "Passed: 12 contenders, 1 winner, 11 conflicts. Ownership, duplicate retries, split 2 + 4, receipts, cancellation, returns, new stock, requests and stale edits passed.",
);
