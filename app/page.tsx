"use client";
import {
  useCallback,
  useEffect,
  useState,
  useRef,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  LayoutGrid,
  MapPinned,
  KeyRound,
  LogOut,
  ShieldCheck,
  Truck,
  HouseHeart,
  Activity,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  MapPin,
  Package,
  Navigation,
  CirclePlay,
  AlertCircle,
  HandHeart,
  Route,
  RefreshCw,
  CircleCheck,
  SlidersHorizontal,
  Info,
  Copy,
} from "lucide-react";
import {
  areas,
  counts,
  destination,
  distance,
  itinerary,
  match,
  shelter,
  desk,
  total,
  practicePeople,
  startDrive,
  sortPickups,
  type Member,
  type Bag,
  type Need,
  type Drive,
  type Action,
  type Kind,
} from "./drive";
import { api, errorText } from "./client";
import { Drill, initials } from "./Drill";

import {
  Welcome,
  SignIn,
  account,
  labels,
  Switcher,
  type UserSession,
} from "./Access";
import { RouteMap } from "./RouteMap";
const icons = [LayoutGrid, Truck, HouseHeart, Activity, MapPinned];
type Modal =
  | "demo"
  | "pickup"
  | "profile"
  | "request"
  | "list"
  | "need"
  | "bag"
  | "adjust"
  | "direct"
  | "receive"
  | "filters"
  | "drive"
  | "release"
  | "return";
const fmt = (date: number) =>
  new Date(date).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });
const description = (bag: Bag) =>
  bag.qty +
  " " +
  bag.kind.toLowerCase().replace(/s$/, bag.qty === 1 ? "" : "s");
const phaseTitle = {
  available: "Available",
  reserved: "Claimed",
  transit: "On the way",
  delivered: "Delivered",
};
function Dialog({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label="Drive actions"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="inside">
        <button className="close icon" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Thumb({ kind }: { kind: Kind }) {
  return (
    <span className={"thumb " + kind}>
      <img alt="" src={"/" + kind.toLowerCase() + ".webp"} />
    </span>
  );
}
function Progress({ d, n }: { d: Drive; n: Need }) {
  const { reserved, travel, open } = counts(d, n);
  return (
    <div
      className="progress"
      role="img"
      aria-label={
        n.received +
        " received, " +
        (reserved + travel) +
        " assigned, " +
        open +
        " still needed"
      }
    >
      <i style={{ width: (n.received / n.target) * 100 + "%" }} />
      <i style={{ width: ((reserved + travel) / n.target) * 100 + "%" }} />
    </div>
  );
}
function Summary({ d, online }: { d: Drive; online: boolean }) {
  const received = d.needs.reduce((sum, n) => sum + n.received, 0);
  const travel = d.needs.reduce((sum, n) => sum + counts(d, n).travel, 0);
  const open = d.needs.reduce((sum, n) => sum + counts(d, n).open, 0);
  const reserved = d.needs.reduce((sum, n) => sum + counts(d, n).reserved, 0);
  return (
    <section className="hero">
      <div className="scene" />
      <div className="heroContent">
        <div className="location">
          <span className={online ? "live" : "paused"}>
            <i />
            {online ? "Live" : "Connecting"}
          </span>
          <span>New Delhi, India</span>
        </div>
        <h1>Delhi Winter Drive</h1>
        <div className="stats">
          <div>
            <strong>{received}</strong>
            <span>Received</span>
          </div>
          <div>
            <strong>{travel}</strong>
            <span>On the way</span>
          </div>
          {reserved > 0 && (
            <div>
              <strong>{reserved}</strong>
              <span>Reserved</span>
            </div>
          )}
          <div>
            <strong>{open}</strong>
            <span>Still needed</span>
          </div>
        </div>
      </div>
    </section>
  );
}
function ShelterRow({
  n,
  d,
  onClick,
}: {
  n: Need;
  d: Drive;
  onClick: () => void;
}) {
  const { open, travel, reserved } = counts(d, n);
  return (
    <button className="shelterRow" onClick={onClick}>
      <span className="spread">
        <strong>{n.name}</strong>
        <ChevronRight size={18} />
      </span>
      <span className="needsub">
        {n.urgent && open > 0 && <span className="urgent">Urgent</span>}
        {n.area} · {n.kind}
      </span>
      <Progress d={d} n={n} />
      <span className="spread micro">
        <span>
          {n.received}/{n.target} received
          {travel + reserved > 0
            ? " · " + (travel + reserved) + " assigned"
            : ""}
        </span>
        <b>
          {open
            ? open + " needed"
            : n.received === n.target
              ? "Fulfilled"
              : "Covered"}
        </b>
      </span>
    </button>
  );
}
function RouteView({ d, b, stops }: { d: Drive; b: Bag; stops: Bag["stops"] }) {
  const left = b.qty - total(stops) - b.delivered;
  return (
    <div className="route">
      <div>
        <MapPin />
        <span>
          <small>Collect from · {b.area}</small>
          <strong>{b.name}</strong>
        </span>
      </div>
      {stops.map((s) => {
        const n = destination(d, s.id);
        return (
          <div key={s.id}>
            <HouseHeart />
            <span>
              <small>
                Deliver {s.qty} · {n.area}
              </small>
              <strong>{n.name}</strong>
            </span>
          </div>
        );
      })}
      {left > 0 && (
        <div>
          <AlertCircle />
          <span>
            {b.phase === "transit"
              ? "Return " + left + " extra items to " + b.name
              : "Waiting for requests for " + left + " more items"}
          </span>
        </div>
      )}
    </div>
  );
}
function Handover({ d, b }: { d: Drive; b: Bag }) {
  const [hindi, changeLanguage] = useState(false);
  const [copied, mark] = useState("");
  const item = hindi
    ? b.kind === "Blankets"
      ? "कंबल"
      : "जैकेट"
    : b.kind.toLowerCase();
  const lines = [
    (hindi ? "स्वयंसेवक" : "Volunteer") + " · " + b.owner,
    (hindi ? "संग्रह स्थल" : "Pickup") + " · " + b.name + ", " + b.area,
    ...b.stops.map((s) => {
      const n = destination(d, s.id);
      return s.qty + " " + item + " · " + n.name + ", " + n.area;
    }),
  ];
  const extra = b.qty - b.delivered - total(b.stops);
  if (extra)
    lines.push(
      (hindi ? "वापस करें" : "Return") +
        " · " +
        extra +
        " " +
        item +
        " · " +
        b.name,
    );
  lines.push(
    hindi
      ? "सामान मिलने पर शेल्टर डेस्क पर पुष्टि करें।"
      : "Confirm receipt at the shelter desk.",
  );
  return (
    <details className="handover">
      <summary>Handover note · हिंदी / English</summary>
      <div className="two">
        {["English", "हिंदी"].map((label, i) => (
          <button
            className={hindi === !!i ? "primary" : "outline"}
            type="button"
            key={label}
            aria-pressed={hindi === !!i}
            onClick={() => {
              changeLanguage(!!i);
              mark("");
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <p lang={hindi ? "hi" : "en"}>{lines.join("\n")}</p>
      <button
        className="text"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(lines.join("\n"));
            mark(hindi ? "कॉपी हो गया" : "Copied");
          } catch {
            mark("Select and copy the note above.");
          }
        }}
      >
        <Copy />
        {copied || (hindi ? "कॉपी करें" : "Copy handover note")}
      </button>
    </details>
  );
}
function Entry({
  member,
  request,
  busy,
  submit,
}: {
  member: Member;
  request: boolean;
  busy: boolean;
  submit: (a: Action) => void;
}) {
  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    submit({
      actor: request ? shelter : desk,
      op: request ? "request" : "list",
      qty: Number(data.get("qty")),
      kind: data.get("kind") as Kind,
      area: member.area,
      name: member.name,
      urgent: data.has("urgent"),
    });
  }
  return (
    <form onSubmit={send}>
      <div className="overline">{request ? shelter : desk}</div>
      <h2>{request ? "Request supplies" : "List a pickup"}</h2>
      <div className="note">
        <MapPin />
        {member.name} · {member.area}
      </div>
      <div className="two">
        <label>
          Items
          <select name="kind">
            <option>Blankets</option>
            <option>Jackets</option>
          </select>
        </label>
        <label>
          Quantity
          <input
            name="qty"
            type="number"
            min="1"
            max="999"
            required
            placeholder="6"
          />
        </label>
      </div>
      {request ? (
        <label className="check">
          <input type="checkbox" name="urgent" />
          Needed urgently tonight
        </label>
      ) : (
        <p>
          Pack this quantity as one bag. A volunteer can claim it when all items
          have a destination.
        </p>
      )}
      <button className="primary fill" disabled={busy}>
        {request ? "Post request" : "List pickup"}
      </button>
    </form>
  );
}
export default function Home() {
  const [session, setSession] = useState<UserSession>();
  const [active, activate] = useState<Member>();
  const [room, setRoom] = useState("");
  const [entry, openEntry] = useState<"account" | "demo" | null>(null);
  const [initial, selectInitial] = useState<Member["role"]>();
  const [failure, fail] = useState("");
  const [demoBackend, setDemoBackend] = useState("");
  function startPractice(person: Member, existing?: string) {
    const next = existing || "practice-" + crypto.randomUUID();
    const url = new URL(location.href);
    url.search = "?drive=" + next;
    window.history.replaceState(null, "", url);
    sessionStorage.setItem("role-" + next, person.id);
    setRoom(next);
    activate(person);
    openEntry(null);
  }
  function exit() {
    history.replaceState(null, "", location.pathname);
    activate(undefined);
    setRoom("");
    openEntry(null);
    window.scrollTo({ top: 0 });
  }
  function join(s: UserSession) {
    fail("");
    setSession(s);
    activate(s.member);
    setRoom("team");
    openEntry(null);
  }
  useEffect(() => {
    const drive = new URLSearchParams(location.search).get("drive");
    const practicing = drive && /^practice-[a-f0-9-]{36}$/.test(drive);
    if (practicing)
      startPractice(
        practicePeople.find(
          (p) => p.id === sessionStorage.getItem("role-" + drive),
        ) || practicePeople[0],
        drive,
      );
    account()
      .then((s) => {
        setSession(s);
        if (s.member && !practicing && !location.search) join(s);
      })
      .catch(() => fail("Sign-in is unavailable. Check your connection."));
    const expire = () => {
      exit();
      setSession(undefined);
      void account()
        .then(setSession)
        .catch(() => fail("Check your connection, then retry."));
      fail("Your sign-in changed. Reopen your dashboard or sign in again.");
    };
    window.addEventListener("session-ended", expire);
    return () => window.removeEventListener("session-ended", expire);
  }, []);
  async function logout() {
    if (session?.logout) {
      window.location.assign(session.logout);
      return;
    }
    try {
      setSession(await account({ op: "logout" }));
      exit();
    } catch {
      window.alert("Could not sign out. Check your connection and try again.");
    }
  }
  if (active && room)
    return (
      <Board
        key={room + active.id}
        member={active}
        room={room}
        change={(p) => startPractice(p, room)}
        leave={exit}
        logout={logout}
      />
    );
  return (
    <>
      <Welcome
        session={session}
        loadingError={failure}
        open={(r) => {
          if (session?.member) join(session);
          else {
            selectInitial(r);
            openEntry("account");
          }
        }}
        practice={(p) => startPractice(p)}
        drill={() => {
          openEntry("demo");
          void api("main")
            .then((x) => setDemoBackend(x.backend))
            .catch(() => fail("Check your connection."));
        }}
      />
      {entry && (
        <Dialog close={() => openEntry(null)}>
          {entry === "account" && session ? (
            <SignIn session={session} initial={initial} done={join} />
          ) : demoBackend ? (
            <Drill backend={demoBackend} />
          ) : (
            <p>{failure || "Connecting to practice drive…"}</p>
          )}
        </Dialog>
      )}
    </>
  );
}
function Board({
  member,
  room,
  change,
  leave,
  logout,
}: {
  member: Member;
  room: string;
  change: (p: Member) => void;
  leave: () => void;
  logout: () => void;
}) {
  const practicing = room.startsWith("practice-");
  const actor = member.name;
  const volunteer = member.role === "Volunteer",
    collection = member.role === "Collection",
    isShelter = member.role === "Shelter";
  const tabs = [
    "Overview",
    volunteer ? "My runs" : collection ? "Inventory" : "My requests",
    "Shelters",
    "Activity",
    "Map",
  ];
  const [d, setDrive] = useState<Drive>(() => startDrive(room));
  const [backend, setBackend] = useState("");
  const [online, setOnline] = useState(false);
  const [tab, setTab] = useState(0);
  const [modal, setModal] = useState<Modal | null>(null);
  const [selected, select] = useState("");
  const [selectedBag, selectBag] = useState("");
  const [filter, setFilter] = useState("All");
  const [query, search] = useState("");
  const [sort, setSort] = useState("Suggested");
  const [status, setStatus] = useState("Available");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, notify] = useState("");
  const [connected, connect] = useState(false);
  const sending = useRef(false);
  const activeKey = useRef({ action: "", key: "" });
  const [editRev, setEditRev] = useState(0);
  function show(next: Modal | null, id = "") {
    if (sending.current) return;
    setError("");
    setModal(next);
    if (id) select(id);
    if (next === "adjust") setEditRev(d.revision);
  }
  function go(next: number) {
    show(null);
    setTab(next);
    search("");
    setStatus("Available");
    setFilter("All");
    setSort("Suggested");
    window.scrollTo({ top: 0 });
  }
  const activityKey = "br-seen-" + room + member.id;
  const [seen, setSeen] = useState(() =>
    Number(sessionStorage.getItem(activityKey) || "0"),
  );
  useEffect(() => {
    if (tab === 3 && d.revision) {
      sessionStorage.setItem(activityKey, String(d.revision));
      setSeen(d.revision);
    }
  }, [tab, d.revision, activityKey]);
  const sync = useCallback(async () => {
    if (!room) return;
    try {
      const result = await api(room, undefined, undefined, member);
      setDrive((old) =>
        old.revision > result.data.revision ? old : result.data,
      );
      setOnline(true);
      connect(true);
      setBackend(result.backend);
    } catch {
      setOnline(false);
    }
  }, [room, member]);
  useEffect(() => {
    void sync();
    const refresh = () => {
      if (!document.hidden) void sync();
    };
    const timer = setInterval(refresh, 5000);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [sync]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => notify(""), 4300);
    return () => clearTimeout(t);
  }, [toast]);
  async function mutate(a: Action, message: string, after?: number) {
    if (sending.current) return;
    setError("");
    sending.current = true;
    setBusy(true);
    const signature = JSON.stringify(a);
    if (activeKey.current.action !== signature)
      activeKey.current = { action: signature, key: crypto.randomUUID() };
    try {
      const result = await api(
        room,
        { ...a, key: activeKey.current.key },
        d,
        member,
      );
      setDrive((old) =>
        old.revision > result.data.revision ? old : result.data,
      );
      activeKey.current = { action: "", key: "" };
      notify(message);
      setOnline(true);
      setModal(null);
      if (after !== undefined) {
        setTab(after);
        search("");
        setStatus("Available");
        setFilter("All");
        window.scrollTo({ top: 0 });
      }
    } catch (e) {
      setError(errorText(e));
      void sync();
    } finally {
      setBusy(false);
      sending.current = false;
    }
  }
  const mine = d.bags.filter(
    (b) => b.volunteerId === member.id && b.phase !== "delivered",
  );
  const inventory = d.bags.filter((b) => b.pointId === member.id);
  const requests = d.needs.filter((n) => n.shelterId === member.id);
  const mayManage = (n: Need) => isShelter && n.shelterId === member.id;
  const available = d.bags.filter((b) => b.phase === "available");
  const visible = (
    tab === 1
      ? collection
        ? inventory
        : mine
      : status === "Available"
        ? available
        : d.bags.filter(
            (b) => b.phase !== "available" && b.phase !== "delivered",
          )
  ).filter(
    (b) =>
      (tab === 1 || filter === "All" || filter === b.kind) &&
      [
        b.name,
        b.area,
        b.kind,
        b.owner,
        itinerary(d, b.phase === "available" ? match(d, b) : b.stops),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const km = (b: Bag) => {
    const stop = (b.phase === "available" ? match(d, b) : b.stops)[0];
    return stop ? distance(b.area, destination(d, stop.id).area) : Infinity;
  };
  const sortedVisible = sortPickups(
    d,
    visible,
    member.area,
    sort === "Shortest distance" ? "Shortest distance" : "Suggested",
  );
  const b = d.bags.find((row) => row.id === selected);
  const n = d.needs.find((row) => row.id === selected);
  const inbound = d.bags.filter((b) => b.stops.some((s) => s.id === selected));
  const receipt = inbound.find((b) => b.id === selectedBag);
  const count = receipt?.stops.find((s) => s.id === selected)?.qty;
  const updated = mine.filter((b) => b.changed);
  function practiceHint() {
    if (volunteer) {
      if (updated.length)
        return "Review the new stops and accept the route to get current handover codes.";
      const run = mine[0];
      if (run?.phase === "reserved")
        return (
          "Switch to " +
          run.name +
          " for the pickup code. Come back to " +
          actor +
          " and open Manage run to enter it."
        );
      if (run)
        return run.stops.length
          ? "Open Manage run for each delivery code. Switch to the receiving shelter and choose Review, then Receive."
          : "Open Manage run to record the return of the surplus.";
      if (available.length)
        return "Claim a pickup, then switch to the collection point to see its code.";
      if (d.bags.some((b) => b.phase === "reserved" || b.phase === "transit"))
        return "Another volunteer has this pickup. Open Activity to see who claimed it.";
      return "Open Activity to see completed handovers or use Drive details to start again.";
    }
    if (collection) {
      const waiting = inventory.find((b) => b.pickupCode);
      if (waiting)
        return (
          "Note the pickup code below. Switch to " +
          waiting.owner +
          " and open My runs → Manage run to enter it."
        );
      return "List a new bag or switch to a volunteer to claim one. The pickup code appears here after a claim.";
    }
    if (requests.length && requests.every((n) => n.received === n.target))
      return "All your requests are fulfilled. Open Activity to review each handover.";
    const arrival = d.bags.find(
      (b) =>
        b.phase === "transit" &&
        b.stops.some((s) => requests.some((n) => n.id === s.id)),
    );
    if (arrival?.changed)
      return (
        "Switch to " +
        arrival.owner +
        " to accept the new route before confirming delivery."
      );
    if (arrival)
      return (
        "Choose Review to log a direct donation or receive the bag. Find the code under " +
        arrival.owner +
        " → My runs → Manage run."
      );
    return "Open a request to log a direct donation. Incoming bags can be received after pickup.";
  }
  const ready = online && connected && !busy;
  function renderBag(b: Bag) {
    const stops = b.phase === "available" ? match(d, b) : b.stops;
    const next = stops[0] ? destination(d, stops[0].id) : null;
    const matched = total(stops) === b.qty;
    const active = b.phase !== "available";
    return (
      <article className="pickup" key={b.id}>
        <Thumb kind={b.kind} />
        <div className="info">
          <div className="name">
            <h3>{description(b)}</h3>
            {b.changed ? (
              <span className="urgent">Route changed</span>
            ) : active ? (
              <span className="tag">{phaseTitle[b.phase]}</span>
            ) : next?.urgent && matched ? (
              <span className="urgent">Urgent</span>
            ) : null}
          </div>
          <div className="locations">
            <span>
              <MapPin />
              {b.name}
            </span>
            <span>
              <HouseHeart />
              {next
                ? next.name +
                  (stops.length > 1 ? " +" + (stops.length - 1) : "")
                : active
                  ? b.phase === "delivered"
                    ? "Delivery confirmed"
                    : "Return surplus"
                  : "Awaiting demand"}
            </span>
          </div>
          {active && <small>{b.owner}</small>}
          {b.pickupCode && (
            <div className="pinCode">
              <KeyRound />
              Pickup code <b>{b.pickupCode}</b>
            </div>
          )}
        </div>
        <div className="pickupAction">
          <button
            className={active || !matched ? "outline" : "primary"}
            onClick={() => show("bag", b.id)}
          >
            {active
              ? b.volunteerId === member.id
                ? "Manage run"
                : "View run"
              : matched && volunteer
                ? "Claim pickup"
                : "View details"}
          </button>
          {next && (
            <small title="Approximate straight-line distance between neighbourhood centres">
              <Navigation size={14} />
              {km(b) < 0.1 ? "Same area" : km(b).toFixed(1) + " km approx."}
            </small>
          )}
        </div>
      </article>
    );
  }
  function bagContent(b: Bag) {
    const proposed = b.phase === "available" ? match(d, b) : b.stops;
    const own = member.id === b.volunteerId;
    const command = (op: string) => ({
      op,
      id: b.id,
      actor,
      plan: JSON.stringify(proposed),
    });
    return (
      <>
        <div className="overline">
          {phaseTitle[b.phase]} · {b.owner || b.area}
        </div>
        <h2>{description(b)}</h2>
        {b.changed && (
          <div className="note">
            <Route />
            Shelter demand changed. Review your new stops before continuing.
          </div>
        )}
        <RouteView d={d} b={b} stops={proposed} />
        {own && !b.changed && b.phase !== "delivered" && (
          <Handover d={d} b={b} />
        )}
        {b.pickupCode && (
          <div className="codeBlock">
            <small>Give this code to {b.owner} on collection</small>
            <strong>{b.pickupCode}</strong>
          </div>
        )}
        {b.receiptCodes &&
          b.stops.map((s) => (
            <div key={s.id} className="codeBlock">
              <small>
                Show only at {destination(d, s.id).name} · {s.qty} items
              </small>
              <strong>{b.receiptCodes?.[s.id]}</strong>
            </div>
          ))}
        {b.phase === "delivered" && (
          <div className="note">
            <ShieldCheck />
            All {b.delivered} items received.
          </div>
        )}
        {volunteer && b.phase === "available" && (
          <>
            <p>
              Urgent requests come first, then the closest matching
              neighbourhood. Distances are estimates between area centres.
            </p>
            <button
              className="primary fill"
              disabled={!ready || total(proposed) !== b.qty}
              onClick={() =>
                mutate(
                  command("claim"),
                  "Pickup reserved for " + actor + ".",
                  1,
                )
              }
            >
              Confirm pickup claim
            </button>
          </>
        )}
        {own && b.changed && (
          <button
            className="primary fill"
            disabled={!ready}
            onClick={() => mutate(command("ack"), "New route accepted.")}
          >
            Accept updated route
          </button>
        )}
        {own && b.phase === "reserved" && (
          <>
            {!b.changed && (
              <button
                className="primary fill"
                disabled={!ready}
                onClick={() => show("pickup")}
              >
                <KeyRound />
                Verify pickup code
              </button>
            )}
            <button className="text fill" onClick={() => show("release")}>
              Release pickup
            </button>
          </>
        )}
        {own && b.phase === "transit" && !b.changed && !b.stops.length && (
          <button className="primary fill" onClick={() => show("return")}>
            Return surplus
          </button>
        )}
        {b.phase === "transit" && !b.changed && b.stops.length > 0 && (
          <>
            <p>
              The shelter desk confirms each handover when the items arrive.
            </p>
            {b.stops.map((stop) => (
              <button
                key={stop.id}
                className="outline fill"
                onClick={() => show("need", stop.id)}
              >
                Open {destination(d, stop.id).name}
              </button>
            ))}
          </>
        )}
        {!own && b.owner && b.phase !== "delivered" && (
          <p>
            {b.owner} is handling this pickup. Only the assigned volunteer can
            change its status.
          </p>
        )}
      </>
    );
  }
  function needContent(n: Need) {
    const { reserved, travel, open } = counts(d, n);
    return (
      <>
        <div className="overline">Shelter desk · {n.area}</div>
        <h2>{n.name}</h2>
        <p>
          {n.target} {n.kind.toLowerCase()} requested
        </p>
        <Progress d={d} n={n} />
        <div className="metrics">
          {[
            ["Received", n.received],
            ["Reserved", reserved],
            ["In transit", travel],
            ["Needed", open],
          ].map(([key, value]) => (
            <div key={key}>
              <strong>{value}</strong>
              <small>{key}</small>
            </div>
          ))}
        </div>
        {inbound.map((b) => (
          <div className="checkline" key={b.id}>
            <div>
              <strong>{b.owner}</strong>
              <small>
                {b.stops.find((s) => s.id === n.id)?.qty} {b.kind.toLowerCase()}{" "}
                · {b.changed ? "Route pending" : phaseTitle[b.phase]}
              </small>
            </div>
            {mayManage(n) && b.phase === "transit" && !b.changed && (
              <button
                className="primary"
                onClick={() => {
                  selectBag(b.id);
                  show("receive");
                }}
              >
                Receive
              </button>
            )}
          </div>
        ))}
        {mayManage(n) && n.received < n.target && (
          <button className="primary fill" onClick={() => show("direct")}>
            <HandHeart />
            Log direct donation
          </button>
        )}
        {mayManage(n) && (
          <button className="outline fill" onClick={() => show("adjust")}>
            Edit target
          </button>
        )}
      </>
    );
  }
  const summary = <Summary d={d} online={online} />;
  const renderRequests = (items: Need[]) =>
    items.length ? (
      <div className="shelterGrid">
        {items.map((n) => (
          <div className="panel" key={n.id}>
            <ShelterRow n={n} d={d} onClick={() => show("need", n.id)} />
          </div>
        ))}
      </div>
    ) : (
      <div className="empty panel">
        <HouseHeart />
        <h3>No requests yet</h3>
        <p>
          {isShelter
            ? "Post the number of items you need."
            : "New requests will appear here."}
        </p>
      </div>
    );
  const addRequest = isShelter && (
    <button className="primary" onClick={() => show("request")}>
      <Plus />
      New request
    </button>
  );
  const addBag = collection && (
    <button className="primary" onClick={() => show("list")}>
      <Plus />
      List pickup
    </button>
  );
  const stock = (phase: Bag["phase"]) =>
    inventory
      .filter((b) => b.phase === phase)
      .reduce((sum, b) => sum + b.qty - b.delivered, 0);
  const delivered = inventory.reduce((sum, b) => sum + b.delivered, 0);
  const personal = collection ? (
    <div className="stockGrid">
      {[
        ["Available", stock("available")],
        ["Reserved", stock("reserved")],
        ["In transit", stock("transit")],
        ["Delivered", delivered],
      ].map(([title, qty]) => (
        <div key={title}>
          <small>{title}</small>
          <strong>{qty}</strong>
        </div>
      ))}
    </div>
  ) : null;
  const inboxCount = d.revision - seen;
  const filters =
    filter !== "All" || query || status !== "Available" || sort !== "Suggested";
  return (
    <>
      <header>
        <div className="shell top">
          <button className="brand" onClick={() => go(0)}>
            <img src="/favicon.svg" alt="" />
            Blanket Run
          </button>
          <nav>
            {tabs.map((label, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={label}
                  aria-current={tab === i ? "page" : undefined}
                  onClick={() => go(i)}
                >
                  <Icon />
                  {label}
                  {i === 3 && inboxCount > 0 && <em>{inboxCount}</em>}
                  {i === 1 && mine.length > 0 && <em>{mine.length}</em>}
                </button>
              );
            })}
          </nav>
          <div className="actions">
            <button
              className="outline demo"
              onClick={() => show("demo")}
              disabled={!connected}
            >
              <CirclePlay />
              Run demo
            </button>
            <button
              className="profile"
              aria-label={"Profile for " + actor}
              onClick={() => show("profile")}
            >
              <span className="avatar">{initials(actor).slice(0, 2)}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <div className="identityBar">
          <div>
            <strong>{actor}</strong>
            <small>
              {labels[member.role]} · {member.area}
            </small>
          </div>
          <div className="controls">
            {practicing && (
              <button className="outline" onClick={() => show("profile")}>
                Switch role
              </button>
            )}
            {practicing ? (
              <button className="text" onClick={leave}>
                Exit demo
              </button>
            ) : (
              <button className="text" onClick={() => show("profile")}>
                Account
              </button>
            )}
          </div>
        </div>
        {tab === 0 && summary}
        {practicing && (tab === 0 || tab === 1) && (
          <div className="practiceGuide">
            <Info />
            <span>
              <strong>Practice drive</strong> · {practiceHint()}
            </span>
            <button onClick={() => show("drive")}>Share drive</button>
          </div>
        )}
        {tab === 0 && volunteer && mine.length > 0 && (
          <button className="note alert" onClick={() => go(1)}>
            <Truck />
            You have {mine.length} active {mine.length === 1 ? "run" : "runs"}.
            Open My runs <ChevronRight />
          </button>
        )}
        {!online && !!room && (
          <div className="note">
            <RefreshCw size={17} />
            {connected
              ? "Connection lost. Showing last known counts."
              : "Connecting to the drive…"}
            <button onClick={() => void sync()}>Retry</button>
          </div>
        )}
        {updated.length > 0 && (
          <button
            className="note alert"
            onClick={() => show("bag", updated[0].id)}
          >
            <Route />
            Your route changed. Review the new delivery stops.
            <ChevronRight />
          </button>
        )}
        {tab !== 0 && (
          <div className="pageTitle spread">
            <div>
              <div className="overline">Delhi Winter Drive</div>
              <h1>{tabs[tab]}</h1>
            </div>
            {(tab === 2 || tab === 1) && addRequest}
            {tab === 1 && addBag}
            {tab === 3 && (
              <button className="outline" onClick={() => show("drive")}>
                <Info />
                Drive details
              </button>
            )}
          </div>
        )}
        {(tab === 0 || tab === 1) && personal}
        {tab === 4 ? (
          <RouteMap
            d={d}
            openBag={(id) => show("bag", id)}
            openNeed={(id) => show("need", id)}
          />
        ) : isShelter && (tab === 0 || tab === 1) ? (
          <>
            <div className="sectionTitle spread boardTitle">
              <h2>Your shelter requests</h2>
              {tab === 0 && addRequest}
            </div>
            {renderRequests(requests)}
            {tab === 0 && (
              <>
                <div className="sectionTitle spread boardTitle">
                  <h2>Incoming deliveries</h2>
                </div>
                <div className="stack">
                  {d.bags
                    .filter((b) =>
                      b.stops.some((s) => requests.some((n) => n.id === s.id)),
                    )
                    .map((b) => (
                      <article className="pickup" key={b.id}>
                        <Thumb kind={b.kind} />
                        <div>
                          <h3>{b.owner}</h3>
                          <p>
                            {b.stops
                              .filter((s) =>
                                requests.some((n) => n.id === s.id),
                              )
                              .reduce((t, s) => t + s.qty, 0)}{" "}
                            {b.kind.toLowerCase()} ·{" "}
                            {b.changed
                              ? "Route update pending"
                              : phaseTitle[b.phase]}
                          </p>
                        </div>
                        <button
                          className="outline"
                          onClick={() =>
                            show(
                              "need",
                              b.stops.find((s) =>
                                requests.some((n) => n.id === s.id),
                              )!.id,
                            )
                          }
                        >
                          Review
                        </button>
                      </article>
                    ))}
                  {!d.bags.some((b) =>
                    b.stops.some((s) => requests.some((n) => n.id === s.id)),
                  ) && (
                    <div className="empty panel">
                      <Truck />
                      <p>
                        When a volunteer claims a bag for you, it will appear
                        here.
                      </p>
                    </div>
                  )}
                </div>
              </>
            )}
          </>
        ) : tab === 0 || tab === 1 ? (
          <div className="columns">
            <section>
              <div className="sectionTitle spread">
                <h2>
                  {collection
                    ? "Your collection point"
                    : tab === 1
                      ? actor
                      : status === "Available"
                        ? "Available pickups"
                        : "Claimed pickups"}{" "}
                  <em>{collection ? inventory.length : visible.length}</em>
                </h2>
                <div className="controls">
                  {collection && tab === 0 && addBag}
                  {tab === 0 && volunteer && (
                    <>
                      <button
                        className={
                          "outline icon" + (filters ? " selected" : "")
                        }
                        aria-label="Filter pickups"
                        title="Filter pickups"
                        onClick={() => show("filters")}
                      >
                        <SlidersHorizontal />
                      </button>
                    </>
                  )}
                  {tab === 1 && volunteer && (
                    <button className="outline" onClick={() => go(0)}>
                      Find pickups
                    </button>
                  )}
                </div>
              </div>
              {filters && tab === 0 && (
                <button className="chip" onClick={() => go(0)}>
                  Clear filters <X />
                </button>
              )}
              <div className="stack">
                {(collection ? inventory : sortedVisible).map(renderBag)}
                {(collection ? inventory : sortedVisible).length === 0 && (
                  <div className="empty panel">
                    <Package />
                    <h3>
                      {collection
                        ? "No stock listed"
                        : tab === 1
                          ? "No active pickups"
                          : "No matching pickups"}
                    </h3>
                    <p>
                      {collection
                        ? "List your first packed bag above."
                        : tab === 1
                          ? "Claim a bundle to see your delivery stops here."
                          : "New bags will appear here as collection points list them."}
                    </p>
                    {!collection && (filters || tab === 1) && (
                      <button className="outline" onClick={() => go(0)}>
                        Show available pickups
                      </button>
                    )}
                  </div>
                )}
              </div>
            </section>
            <aside>
              <div className="sectionTitle spread">
                <h2>Shelter needs</h2>
                <button className="text" onClick={() => go(2)}>
                  View all
                </button>
              </div>
              <div className="panel">
                {d.needs.slice(0, 3).map((n) => (
                  <ShelterRow
                    key={n.id}
                    n={n}
                    d={d}
                    onClick={() => show("need", n.id)}
                  />
                ))}
                {!d.needs.length && (
                  <p className="empty">Waiting for shelter requests.</p>
                )}
              </div>
            </aside>
          </div>
        ) : tab === 2 ? (
          renderRequests(d.needs)
        ) : (
          <section className="panel activity">
            {!d.events.length && (
              <p className="empty">Your drive activity will appear here.</p>
            )}
            {d.events.map((ev, i) => (
              <div key={ev.time + "-" + i}>
                <span className="logIcon">
                  {ev.actor === desk ? (
                    <Package />
                  ) : ev.actor === shelter ? (
                    <HouseHeart />
                  ) : (
                    <Truck />
                  )}
                </span>
                <div>
                  <strong>{ev.actor}</strong>
                  <p>{ev.message}</p>
                </div>
                <time>{fmt(ev.time)} IST</time>
              </div>
            ))}
          </section>
        )}
        <footer>
          <span>
            {practicing ? "Practice drive" : "Delhi Winter Drive"} · {actor}
          </span>
          <button onClick={() => show("drive")}>
            <Info />
            Drive details
          </button>
        </footer>
      </main>
      {modal && (
        <Dialog key={modal} close={() => show(null)}>
          {modal === "demo" && <Drill backend={backend} />}
          {modal === "profile" && (
            <>
              {practicing ? (
                <Switcher
                  member={member}
                  change={(p) => {
                    show(null);
                    change(p);
                  }}
                />
              ) : (
                <>
                  <div className="overline">Signed in</div>
                  <h2>{actor}</h2>
                  <p>
                    {labels[member.role]} · {member.area}
                  </p>
                  <button className="outline fill" onClick={leave}>
                    Explore practice roles
                  </button>
                  <button className="text fill" onClick={logout}>
                    <LogOut />
                    Sign out
                  </button>
                </>
              )}
              <button className="outline fill" onClick={() => show("drive")}>
                Drive details
              </button>
            </>
          )}
          {modal === "drive" && (
            <>
              <div className="overline">
                {practicing ? "Practice drive" : "Account workspace"}
              </div>
              <h2>Delhi Winter Drive</h2>
              <p>
                {practicing
                  ? "Share this link with another tab or a person who can access this site. Each tab can use a different practice role."
                  : "Every account has one role. Only the registered collection point can see pickup codes. Only the assigned volunteer sees delivery codes."}
              </p>
              <div className="note">
                <Info />
                {backend || "Connecting…"} · Revision {d.revision}
              </div>
              <button
                className="primary fill"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(location.href);
                    notify("Drive link copied.");
                    show(null);
                  } catch {
                    setError("Copy the link from your address bar.");
                  }
                }}
              >
                <Copy />
                Copy drive link
              </button>
              {practicing && (
                <button
                  className="outline fill"
                  onClick={() => {
                    location.search = "drive=practice-" + crypto.randomUUID();
                  }}
                >
                  Start a fresh demo drive
                </button>
              )}
            </>
          )}
          {modal === "filters" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                search(String(data.get("query")).trim());
                setFilter(String(data.get("kind")));
                setSort(String(data.get("sort")));
                setStatus(String(data.get("status")));
                show(null);
              }}
            >
              <h2>Filter pickups</h2>
              <label>
                Find a location or volunteer
                <input
                  name="query"
                  placeholder="Search the drive"
                  defaultValue={query}
                />
              </label>
              <label>
                Pickup status
                <select name="status" defaultValue={status}>
                  <option>Available</option>
                  <option>Claimed</option>
                </select>
              </label>
              <label>
                Items
                <select name="kind" defaultValue={filter}>
                  <option>All</option>
                  <option>Blankets</option>
                  <option>Jackets</option>
                </select>
              </label>
              <label>
                Sort by
                <select name="sort" defaultValue={sort}>
                  <option>Suggested</option>
                  <option>Shortest distance</option>
                </select>
              </label>
              <p className="empty">
                Suggested puts pickups serving urgent requests first. Distance
                is measured from your neighbourhood to the collection point.
              </p>
              <button className="primary fill">Apply filters</button>
            </form>
          )}
          {(modal === "list" || modal === "request") && (
            <Entry
              member={member}
              request={modal === "request"}
              busy={!ready}
              submit={(a) =>
                void mutate(
                  a,
                  a.op === "list" ? "Pickup listed." : "Request added.",
                  0,
                )
              }
            />
          )}
          {modal === "bag" && b && bagContent(b)}
          {modal === "need" && n && needContent(n)}
          {modal === "receive" && receipt && n && (
            <CodeForm
              key={receipt.id}
              title="Confirm handover"
              detail={
                "Receive " +
                count +
                " " +
                n.kind.toLowerCase() +
                " from " +
                receipt.owner +
                " at " +
                n.name +
                ". Ask the volunteer for your delivery code."
              }
              button="Confirm received"
              disabled={!ready || !!receipt.changed}
              submit={(code) =>
                void mutate(
                  {
                    op: "receive",
                    actor,
                    id: receipt.id,
                    stop: n.id,
                    qty: count,
                    code,
                  },
                  "Receipt saved. Shelter totals updated.",
                )
              }
            />
          )}
          {modal === "pickup" && b && (
            <CodeForm
              title="Verify pickup"
              detail={
                "Ask " +
                b.name +
                " for the six-digit code on their inventory screen."
              }
              button="Mark as picked up"
              disabled={!ready || !!b.changed}
              submit={(code) =>
                void mutate(
                  { op: "pickup", actor, id: b.id, code },
                  "Pickup verified. Show your delivery code at each stop.",
                )
              }
            />
          )}
          {((modal === "receive" && !receipt) || (modal === "bag" && !b)) && (
            <p>
              This handover has already been updated. Close this window to see
              the latest totals.
            </p>
          )}
          {(modal === "release" || modal === "return") && b && (
            <>
              <h2>
                {modal === "release"
                  ? "Release this pickup?"
                  : "Confirm return"}
              </h2>
              <p>
                {modal === "release"
                  ? "Another volunteer will be able to claim this bag."
                  : "Confirm you handed " +
                    (b.qty - b.delivered) +
                    " remaining items back to " +
                    b.name +
                    "."}
              </p>
              <button
                className="primary fill"
                disabled={!ready}
                onClick={() =>
                  mutate(
                    { op: modal, actor, id: b.id, qty: b.qty - b.delivered },
                    "Stock updated.",
                  )
                }
              >
                Confirm {modal}
              </button>
            </>
          )}
          {(modal === "adjust" || modal === "direct") && n && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const qty = Number(new FormData(e.currentTarget).get("qty"));
                void mutate(
                  {
                    op: modal,
                    actor: shelter,
                    id: n.id,
                    qty,
                    revision: editRev,
                  },
                  "Request updated. Any affected volunteers will see their new stops.",
                );
              }}
            >
              <div className="overline">{n.name}</div>
              <h2>
                {modal === "direct" ? "Log direct donation" : "Edit target"}
              </h2>
              <p>
                {n.received} of {n.target} {n.kind.toLowerCase()} received.
                Extra items already on the way will be matched to another
                request or returned.
              </p>
              <label>
                {modal === "direct"
                  ? "Items received outside the drive"
                  : "Total needed, including received items"}
                <input
                  type="number"
                  name="qty"
                  min={modal === "direct" ? 1 : Math.max(1, n.received)}
                  max={modal === "direct" ? n.target - n.received : 999}
                  defaultValue={modal === "adjust" ? n.target : undefined}
                  required
                />
              </label>
              <button className="primary fill" disabled={!ready}>
                Save and update routes
              </button>
            </form>
          )}
          {error && <p role="alert">{error}</p>}
        </Dialog>
      )}
      {toast && (
        <div className="toast" role="status">
          <CircleCheck />
          {toast}
        </div>
      )}
    </>
  );
}

function CodeForm({
  title,
  detail,
  button,
  disabled,
  submit,
}: {
  title: string;
  detail: string;
  button: string;
  disabled: boolean;
  submit: (code: string) => void;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(String(new FormData(e.currentTarget).get("code")));
      }}
    >
      <div className="overline">Verified handover</div>
      <h2>{title}</h2>
      <p>{detail}</p>
      <label>
        Six-digit code
        <input
          name="code"
          className="otp"
          inputMode="numeric"
          autoComplete="off"
          pattern="[0-9]{6}"
          maxLength={6}
          required
          placeholder="000000"
        />
      </label>
      <button className="primary fill" disabled={disabled}>
        <ShieldCheck />
        {button}
      </button>
    </form>
  );
}
