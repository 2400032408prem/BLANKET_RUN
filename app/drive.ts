export type Kind = "Blankets" | "Jackets";
export type Member = {
  id: string;
  role: "Volunteer" | "Shelter" | "Collection";
  name: string;
  area: string;
};
export type Need = {
  shelterId?: string;
  id: string;
  name: string;
  area: string;
  kind: Kind;
  target: number;
  received: number;
  urgent: boolean;
};
export type Stop = { id: string; qty: number };
export type Bag = {
  pointId?: string;
  volunteerId?: string;
  pickupCode?: string;
  receiptCodes?: Record<string, string>;
  id: string;
  name: string;
  area: string;
  kind: Kind;
  qty: number;
  owner: string;
  phase: "available" | "reserved" | "transit" | "delivered";
  stops: Stop[];
  delivered: number;
  changed?: boolean;
  pickedAt?: number;
};
export type Drive = {
  revision: number;
  needs: Need[];
  bags: Bag[];
  events: { time: number; actor: string; message: string }[];
  recent: string[];
};
export type Action = {
  code?: string;
  op: string;
  actor: string;
  id?: string;
  qty?: number;
  area?: string;
  kind?: Kind;
  name?: string;
  urgent?: boolean;
  stop?: string;
  key?: string;
  revision?: number;
  plan?: string;
};
export const volunteers = [
  "Asha Verma",
  "Ravi Kumar",
  "Noor Ali",
  "Kabir Shah",
];
export const desk = "Collection desk";
export const shelter = "Shelter desk";
export const practicePeople: Member[] = [
  { id: "asha", name: volunteers[0], role: "Volunteer", area: "Civil Lines" },
  { id: "ravi", name: volunteers[1], role: "Volunteer", area: "Kashmere Gate" },
  {
    id: "college",
    name: "St. Stephen’s College",
    role: "Collection",
    area: "Civil Lines",
  },
  {
    id: "yamuna",
    name: "Yamuna Night Shelter",
    role: "Shelter",
    area: "Kashmere Gate",
  },
  {
    id: "raahat",
    name: "Raahat Rain Basera",
    role: "Shelter",
    area: "Daryaganj",
  },
];
export function startDrive(id: string): Drive {
  if (id === "team")
    return { revision: 0, needs: [], bags: [], events: [], recent: [] };
  if (!id.startsWith("practice-")) return seed(id.startsWith("demo-"));
  const d = seed(true);
  d.bags[0].pointId = "college";
  d.needs[0].shelterId = "yamuna";
  d.needs[1].shelterId = "raahat";
  return d;
}
export function profile(input: Partial<Member>, id: string): Member {
  const { role, area } = input;
  const name =
    typeof input.name === "string"
      ? input.name.trim().replace(/\s+/g, " ")
      : "";
  if (
    name.length < 2 ||
    name.length > 60 ||
    !area ||
    !Object.hasOwn(areas, area) ||
    (role !== "Volunteer" && role !== "Collection" && role !== "Shelter")
  )
    throw new Problem("Choose a role, a name and a neighbourhood.", 400);
  return { id, role, name, area };
}
export const areas: Record<string, [number, number]> = {
  "Civil Lines": [28.682, 77.223],
  "Kashmere Gate": [28.668, 77.228],
  Daryaganj: [28.644, 77.24],
  "Chandni Chowk": [28.65, 77.23],
  Paharganj: [28.644, 77.212],
  "Karol Bagh": [28.651, 77.191],
  "Connaught Place": [28.632, 77.219],
  Nizamuddin: [28.59, 77.247],
  "Lajpat Nagar": [28.57, 77.243],
  Saket: [28.525, 77.207],
  "Hauz Khas": [28.55, 77.203],
  Rohini: [28.736, 77.112],
  Dwarka: [28.58, 77.05],
  "Rajouri Garden": [28.649, 77.122],
};
export function distance(a: string, b: string) {
  const [x, y] = areas[a],
    [u, v] = areas[b];
  return Math.hypot((x - u) * 111, (y - v) * 97.6);
}
export function seed(drill = false): Drive {
  const needs: Need[] = [
    {
      id: "n1",
      name: "Yamuna Night Shelter",
      area: "Kashmere Gate",
      kind: "Blankets",
      target: drill ? 10 : 30,
      received: drill ? 0 : 20,
      urgent: true,
    },
    {
      id: "n2",
      name: "Umeed Shelter",
      area: "Paharganj",
      kind: "Jackets",
      target: 24,
      received: 12,
      urgent: true,
    },
    {
      id: "n3",
      name: "Raahat Rain Basera",
      area: "Daryaganj",
      kind: "Blankets",
      target: drill ? 4 : 24,
      received: drill ? 0 : 8,
      urgent: false,
    },
    {
      id: "n4",
      name: "Sahara Family Centre",
      area: "Lajpat Nagar",
      kind: "Jackets",
      target: 16,
      received: 8,
      urgent: false,
    },
  ];
  const bag = (
    id: string,
    name: string,
    area: string,
    kind: Kind,
    qty: number,
  ): Bag => ({
    id,
    name,
    area,
    kind,
    qty,
    phase: "available",
    owner: "",
    stops: [],
    delivered: 0,
  });
  const bags = [
    bag("b1", "St. Stephen’s College", "Civil Lines", "Blankets", 6),
    bag("b2", "Gole Market Community Hall", "Connaught Place", "Jackets", 8),
    bag("b3", "Khalsa School", "Chandni Chowk", "Blankets", 10),
    bag("b4", "Central Library", "Daryaganj", "Blankets", 4),
    bag("b5", "Community Centre", "Lajpat Nagar", "Jackets", 5),
    bag("b6", "North Campus Gate", "Civil Lines", "Blankets", 8),
  ];
  Object.assign(bags[5], {
    phase: "transit",
    owner: volunteers[2],
    stops: [{ id: "n3", qty: 8 }],
  });
  return {
    revision: 0,
    needs: drill ? [needs[0], needs[2]] : needs,
    bags: drill ? [bags[0]] : bags,
    recent: [],
    events: drill
      ? []
      : [
          {
            time: Date.now() - 180000,
            actor: desk,
            message: "Listed 6 blankets at St. Stephen’s College.",
          },
          {
            time: Date.now() - 420000,
            actor: volunteers[2],
            message: "Picked up 8 blankets for Raahat Rain Basera.",
          },
          {
            time: Date.now() - 900000,
            actor: shelter,
            message: "Recorded 12 jackets received at Umeed Shelter.",
          },
        ],
  };
}
export const total = (rows: Stop[]) => rows.reduce((sum, r) => sum + r.qty, 0);
export function counts(d: Drive, n: Need) {
  let reserved = 0,
    travel = 0;
  for (const bag of d.bags) {
    const amount = bag.stops.find((s) => s.id === n.id)?.qty || 0;
    if (bag.phase === "reserved") reserved += amount;
    if (bag.phase === "transit") travel += amount;
  }
  return { reserved, travel, open: n.target - n.received - reserved - travel };
}
export function match(d: Drive, b: Bag, origin = b.area): Stop[] {
  let left = b.qty - b.delivered - total(b.stops);
  const candidates = d.needs.filter(
    (n) => n.kind === b.kind && counts(d, n).open > 0,
  );
  candidates.sort(
    (a, c) =>
      Number(c.urgent) - Number(a.urgent) ||
      distance(origin, a.area) - distance(origin, c.area),
  );
  const result: Stop[] = [];
  for (const n of candidates) {
    if (!left) break;
    const qty = Math.min(left, counts(d, n).open);
    result.push({ id: n.id, qty });
    left -= qty;
  }
  return result;
}
export type PickupSort = "Suggested" | "Shortest distance";
export function sortPickups(
  d: Drive,
  bags: Bag[],
  volunteerArea: string,
  sort: PickupSort,
) {
  const pickupDistance = (bag: Bag) => distance(volunteerArea, bag.area);
  const urgency = (bag: Bag) => {
    const stops = bag.phase === "available" ? match(d, bag) : bag.stops;
    return stops.some((stop) => destination(d, stop.id).urgent) ? 0 : 1;
  };
  return [...bags].sort((a, b) => {
    const byUrgency =
      sort === "Suggested" ? urgency(a) - urgency(b) : 0;
    return (
      byUrgency ||
      pickupDistance(a) - pickupDistance(b) ||
      a.name.localeCompare(b.name) ||
      a.id.localeCompare(b.id)
    );
  });
}
export function destination(d: Drive, id: string) {
  return d.needs.find((n) => n.id === id)!;
}
export function itinerary(d: Drive, stops: Stop[]) {
  return stops
    .map((s) => destination(d, s.id).name + " (" + s.qty + ")")
    .join(", ");
}
export class Problem extends Error {
  constructor(
    message: string,
    public status = 409,
  ) {
    super(message);
  }
}
export function commandRole(action: Action) {
  if (["claim", "pickup", "release", "ack", "return"].includes(action.op))
    return "Volunteer";
  if (["request", "adjust", "receive", "direct"].includes(action.op))
    return "Shelter";
  if (action.op === "list") return "Collection";
  throw new Problem("Unknown action.", 400);
}
export function roleOf(actor: string) {
  if (volunteers.includes(actor)) return "Volunteer";
  if (actor === shelter) return "Shelter";
  if (actor === desk) return "Collection";
  throw new Problem("Choose a demo profile.", 403);
}
function quantity(value: unknown) {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value < 1 ||
    value > 999
  )
    throw new Problem("Enter a whole number from 1 to 999.", 400);
  return value;
}
function allocate(d: Drive, b: Bag, origin?: string) {
  for (const stop of match(d, b, origin)) {
    const existing = b.stops.find((s) => s.id === stop.id);
    if (existing) existing.qty += stop.qty;
    else b.stops.push(stop);
  }
}
function rebalance(d: Drive, n: Need) {
  let excess = -counts(d, n).open;
  // Release reservations first, keeping already collected loads intact where possible.
  for (const phase of ["reserved", "transit"]) {
    for (const b of d.bags) {
      if (b.phase !== phase || excess <= 0) continue;
      const stop = b.stops.find((s) => s.id === n.id);
      if (!stop) continue;
      const remove = Math.min(stop.qty, excess);
      stop.qty -= remove;
      excess -= remove;
      b.stops = b.stops.filter((s) => s.qty > 0);
      b.changed = true;
    }
  }
  for (const b of d.bags) {
    if (b.kind !== n.kind || !["transit", "reserved"].includes(b.phase))
      continue;
    const before = JSON.stringify(b.stops);
    allocate(d, b, b.phase === "transit" ? n.area : b.area);
    if (JSON.stringify(b.stops) !== before) b.changed = true;
    if (b.phase === "reserved" && total(b.stops) < b.qty) {
      log(
        d,
        desk,
        "Released " +
          b.owner +
          "’s reservation at " +
          b.name +
          " after demand changed.",
      );
      release(b);
    }
  }
}
function release(b: Bag) {
  delete b.volunteerId;
  delete b.pickupCode;
  delete b.receiptCodes;
  b.owner = "";
  b.phase = "available";
  b.changed = false;
  b.stops = [];
}
function log(d: Drive, actor: string, message: string) {
  d.events.unshift({ time: Date.now(), actor, message });
  d.events = d.events.slice(0, 60);
}
function passcode() {
  const number = crypto.getRandomValues(new Uint32Array(1))[0];
  return String(100000 + (number % 900000));
}
function issueCodes(b: Bag) {
  b.receiptCodes = Object.fromEntries(b.stops.map((s) => [s.id, passcode()]));
}
export function apply(d: Drive, a: Action, member?: Member) {
  if ((member?.role ?? roleOf(a.actor)) !== commandRole(a))
    throw new Problem("This profile cannot perform that action.", 403);
  const b = d.bags.find((row) => row.id === a.id);
  if (member) {
    if (a.op === "request" || a.op === "list") {
      a.name = member.name;
      a.area = member.area;
    } else if (member.role === "Shelter") {
      const need = d.needs.find(
        (n) => n.id === (a.op === "receive" ? a.stop : a.id),
      );
      if (need?.shelterId !== member.id)
        throw new Problem("Only this shelter can update its request.", 403);
    } else if (
      member.role === "Volunteer" &&
      a.op !== "claim" &&
      b?.volunteerId !== member.id
    ) {
      throw new Problem(
        "Only the assigned volunteer can change this pickup.",
        403,
      );
    }
  }
  const say = (message: string) => log(d, a.actor, message);
  if (a.op === "list" || a.op === "request") {
    const name = typeof a.name === "string" ? a.name.trim() : "";
    const area = a.area,
      kind = a.kind,
      qty = quantity(a.qty);
    if (
      !area ||
      !Object.hasOwn(areas, area) ||
      !name ||
      name.length > 65 ||
      !(kind === "Blankets" || kind === "Jackets")
    )
      throw new Problem("Enter a location, area and item type.", 400);
    const id = crypto.randomUUID();
    if (a.op === "list") {
      d.bags.unshift({
        id,
        pointId: member?.id,
        name,
        area,
        kind,
        qty,
        phase: "available",
        stops: [],
        owner: "",
        delivered: 0,
      });
      say("Listed " + qty + " " + kind.toLowerCase() + " at " + name + ".");
    } else {
      const n = {
        id,
        shelterId: member?.id,
        name,
        area,
        kind,
        received: 0,
        target: qty,
        urgent: a.urgent === true,
      };
      d.needs.unshift(n);
      rebalance(d, n);
      say("Requested " + qty + " " + kind.toLowerCase() + " for " + name + ".");
    }
  } else if (a.op === "adjust" || a.op === "direct") {
    const n = d.needs.find((row) => row.id === a.id);
    if (!n) throw new Problem("Shelter request no longer available.");
    const qty = quantity(a.qty);
    if (a.op === "adjust") {
      if (a.revision !== d.revision)
        throw new Problem(
          "The drive has changed. Check the latest counts and try again.",
        );
      if (qty < n.received)
        throw new Problem("The target must include items already received.");
      n.target = qty;
      say(
        "Updated " +
          n.name +
          "’s target to " +
          qty +
          " " +
          n.kind.toLowerCase() +
          ".",
      );
    } else {
      if (n.received + qty > n.target)
        throw new Problem(
          "This exceeds the outstanding request. Check the amount received.",
        );
      n.received += qty;
      say(
        "Recorded " +
          qty +
          " " +
          n.kind.toLowerCase() +
          " donated directly to " +
          n.name +
          ".",
      );
    }
    rebalance(d, n);
  } else {
    if (!b) throw new Problem("Pickup no longer available.");
    const label = b.qty + " " + b.kind.toLowerCase();
    if (a.op === "claim") {
      if (b.phase !== "available")
        throw new Problem(
          "Already claimed by " + b.owner + ". Choose another pickup.",
        );
      const proposed = match(d, b);
      if (total(proposed) !== b.qty)
        throw new Problem(
          "There is no longer enough demand for the whole bag.",
        );
      if (a.plan !== JSON.stringify(proposed))
        throw new Problem(
          "The route changed. Review the new stops and claim again.",
        );
      b.stops = proposed;
      b.phase = "reserved";
      b.owner = a.actor;
      if (member) {
        b.volunteerId = member.id;
        b.pickupCode = passcode();
      }
      say(
        "Claimed " +
          label +
          " at " +
          b.name +
          " for " +
          itinerary(d, b.stops) +
          ".",
      );
    } else if (a.op === "receive") {
      const stop = b.stops.find((s) => s.id === a.stop);
      if (!stop || b.phase !== "transit" || stop.qty !== a.qty || b.changed)
        throw new Problem(
          "Check the current delivery and ask the volunteer to accept any changes.",
        );
      const n = destination(d, stop.id);
      if (
        member &&
        (!b.receiptCodes?.[n.id] || b.receiptCodes[n.id] !== a.code)
      )
        throw new Problem(
          "Ask the volunteer for the current six-digit delivery code.",
          403,
        );
      if (b.receiptCodes) delete b.receiptCodes[n.id];
      n.received += stop.qty;
      b.delivered += stop.qty;
      b.stops = b.stops.filter((s) => s !== stop);
      if (b.delivered === b.qty) b.phase = "delivered";
      say(
        "Confirmed " +
          stop.qty +
          " " +
          b.kind.toLowerCase() +
          " from " +
          b.owner +
          " at " +
          n.name +
          ".",
      );
    } else {
      if (b.owner !== a.actor)
        throw new Problem("Only the assigned volunteer can do that.", 403);
      if (a.op === "release" && b.phase === "reserved") {
        release(b);
        say("Released " + label + " at " + b.name + ".");
      } else if (a.op === "pickup" && b.phase === "reserved" && !b.changed) {
        if (member) {
          if (!b.pickupCode || b.pickupCode !== a.code)
            throw new Problem(
              "Ask the collection point for the current six-digit pickup code.",
              403,
            );
          delete b.pickupCode;
          issueCodes(b);
        }
        b.phase = "transit";
        b.pickedAt = Date.now();
        say("Picked up " + label + " for " + itinerary(d, b.stops) + ".");
      } else if (
        a.op === "ack" &&
        b.changed &&
        a.plan === JSON.stringify(b.stops)
      ) {
        b.changed = false;
        if (member && b.phase === "transit") issueCodes(b);
        say(
          "Accepted a revised route from " +
            b.name +
            ". " +
            (itinerary(d, b.stops) || "Return to collection point."),
        );
      } else if (
        a.op === "return" &&
        b.phase === "transit" &&
        !b.stops.length &&
        !b.changed
      ) {
        const left = b.qty - b.delivered;
        if (a.qty !== left)
          throw new Problem("Check the current amount first.");
        const returned: Bag = {
          ...b,
          id: crypto.randomUUID(),
          qty: left,
          delivered: 0,
          pickedAt: undefined,
        };
        release(returned);
        d.bags.unshift(returned);
        if (b.delivered) {
          b.qty = b.delivered;
          b.phase = "delivered";
          delete b.receiptCodes;
        } else d.bags = d.bags.filter((row) => row !== b);
        say(
          "Returned " +
            left +
            " surplus " +
            b.kind.toLowerCase() +
            " to " +
            b.name +
            ".",
        );
      } else
        throw new Problem("This pickup changed. Review the latest status.");
    }
  }
  d.revision++;
  d.recent = [a.key!, ...d.recent].slice(0, 100);
  if (JSON.stringify(d).length > 95000)
    throw new Problem("This demo drive is full. Start a new drive.", 400);
  return d;
}
