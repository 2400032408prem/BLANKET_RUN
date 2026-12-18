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
  Truck,
  HouseHeart,
  Activity,
  ChevronDown,
  ChevronRight,
  Plus,
  X,
  Check,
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
  seed,
  shelter,
  desk,
  total,
  volunteers,
  type Bag,
  type Need,
  type Drive,
  type Action,
  type Kind,
} from "./drive";
import { api, errorText } from "./client";
import { Drill, initials } from "./Drill";

const tabs = ["Overview", "My runs", "Shelters", "Activity"];
const icons = [LayoutGrid, Truck, HouseHeart, Activity];
type Modal =
  | "demo"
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
  request,
  busy,
  submit,
}: {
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
      area: String(data.get("area")),
      name: String(data.get("name")),
      urgent: data.has("urgent"),
    });
  }
  return (
    <form onSubmit={send}>
      <div className="overline">{request ? shelter : desk}</div>
      <h2>{request ? "Request supplies" : "List a pickup"}</h2>
      <label>
        {request ? "Shelter name" : "Collection point"}
        <input
          name="name"
          placeholder={
            request ? "e.g. Aasra Night Shelter" : "e.g. College reception"
          }
          maxLength={65}
          required
        />
      </label>
      <label>
        Neighbourhood
        <select name="area" required defaultValue="">
          <option value="" disabled>
            Select a Delhi neighbourhood
          </option>
          {Object.keys(areas)
            .sort()
            .map((area) => (
              <option key={area}>{area}</option>
            ))}
        </select>
      </label>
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
  const [d, setDrive] = useState<Drive>(() => seed());
  const [room, setRoom] = useState("");
  const [backend, setBackend] = useState("");
  const [online, setOnline] = useState(false);
  const [actor, setActor] = useState(volunteers[0]);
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
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const drive = params.get("drive") || "main";
    setRoom(/^drive-[a-f0-9-]{36}$/.test(drive) ? drive : "main");
    const saved = sessionStorage.getItem("br-actor");
    if (saved && volunteers.includes(saved)) setActor(saved);
  }, []);
  const sync = useCallback(async () => {
    if (!room) return;
    try {
      const result = await api(room);
      setDrive((old) =>
        old.revision > result.data.revision ? old : result.data,
      );
      setOnline(true);
      connect(true);
      setBackend(result.backend);
    } catch {
      setOnline(false);
    }
  }, [room]);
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
      const result = await api(room, { ...a, key: activeKey.current.key }, d);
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
    (b) => b.owner === actor && b.phase !== "delivered",
  );
  const available = d.bags.filter((b) => b.phase === "available");
  const visible = (
    tab === 1
      ? mine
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
  if (sort === "Shortest distance") visible.sort((a, b) => km(a) - km(b));
  const b = d.bags.find((row) => row.id === selected);
  const n = d.needs.find((row) => row.id === selected);
  const inbound = d.bags.filter((b) => b.stops.some((s) => s.id === selected));
  const receipt = inbound.find((b) => b.id === selectedBag);
  const count = receipt?.stops.find((s) => s.id === selected)?.qty;
  const updated = mine.filter((b) => b.changed);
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
                  ? "Return surplus"
                  : "Awaiting demand"}
            </span>
          </div>
          {active && <small>{b.owner}</small>}
        </div>
        <div className="pickupAction">
          <button
            className={active || !matched ? "outline" : "primary"}
            onClick={() => show("bag", b.id)}
          >
            {active
              ? b.owner === actor
                ? "Manage run"
                : "View run"
              : matched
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
    const own = actor === b.owner;
    const command = (op: string) => ({
      op,
      id: b.id,
      actor,
      plan: JSON.stringify(proposed),
    });
    return (
      <>
        <div className="overline">
          {phaseTitle[b.phase]} · {b.owner || actor}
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
        {b.phase === "available" && (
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
                onClick={() =>
                  mutate(
                    command("pickup"),
                    "Pickup recorded. The shelter can now confirm receipt.",
                  )
                }
              >
                Mark as picked up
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
        {!own && b.owner && (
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
            {b.phase === "transit" && !b.changed && (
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
        {n.received < n.target && (
          <button className="primary fill" onClick={() => show("direct")}>
            <HandHeart />
            Log direct donation
          </button>
        )}
        <button className="outline fill" onClick={() => show("adjust")}>
          Edit target
        </button>
      </>
    );
  }
  const summary = <Summary d={d} online={online} />;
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
              aria-label={"Switch volunteer, currently " + actor}
              onClick={() => show("profile")}
            >
              <span className="avatar">{initials(actor)}</span>
              <ChevronDown size={16} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        {tab === 0 && summary}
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
            {tab === 2 && (
              <button className="primary" onClick={() => show("request")}>
                <Plus />
                New request
              </button>
            )}
            {tab === 3 && (
              <button className="outline" onClick={() => show("drive")}>
                <Info />
                Drive details
              </button>
            )}
          </div>
        )}
        {tab === 0 || tab === 1 ? (
          <div className="columns">
            <section>
              <div className="sectionTitle spread">
                <h2>
                  {tab === 1
                    ? actor
                    : status === "Available"
                      ? "Available pickups"
                      : "Claimed pickups"}{" "}
                  <em>{visible.length}</em>
                </h2>
                <div className="controls">
                  {tab === 0 && (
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
                      <button className="primary" onClick={() => show("list")}>
                        <Plus />
                        List pickup
                      </button>
                    </>
                  )}
                  {tab === 1 && (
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
                {visible.map(renderBag)}
                {visible.length === 0 && (
                  <div className="empty panel">
                    <Package />
                    <h3>
                      {tab === 1 ? "No active pickups" : "No matching pickups"}
                    </h3>
                    <p>
                      {tab === 1
                        ? "Claim a bundle to see your delivery stops here."
                        : "Try another filter or list a new donation."}
                    </p>
                    <button className="outline" onClick={() => go(0)}>
                      Show available pickups
                    </button>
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
                <button className="newrequest" onClick={() => show("request")}>
                  <Plus />
                  Add shelter request
                </button>
              </div>
            </aside>
          </div>
        ) : tab === 2 ? (
          <div className="shelterGrid">
            {d.needs.map((n) => (
              <div className="panel" key={n.id}>
                <ShelterRow n={n} d={d} onClick={() => show("need", n.id)} />
              </div>
            ))}
          </div>
        ) : (
          <section className="panel activity">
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
          <span>Sample drive · {actor}</span>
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
              <div className="overline">Demo profiles</div>
              <h2>Switch volunteer</h2>
              <p>
                Pick a name for this tab. Open a second tab as another volunteer
                to test a simultaneous claim.
              </p>
              {volunteers.map((person) => (
                <button
                  className="person"
                  key={person}
                  onClick={() => {
                    sessionStorage.setItem("br-actor", person);
                    setActor(person);
                    show(null);
                    notify("Working as " + person);
                  }}
                >
                  <span className="avatar">{initials(person)}</span>
                  {person}
                  {actor === person && <Check />}
                </button>
              ))}
              <button className="outline fill" onClick={() => show("drive")}>
                Drive details
              </button>
            </>
          )}
          {modal === "drive" && (
            <>
              <div className="overline">Demo workspace</div>
              <h2>Delhi Winter Drive</h2>
              <p>
                This shared example uses fictional requests, demo profiles and
                approximate neighbourhood distances. Anyone with access to the
                drive can switch roles.
              </p>
              <div className="note">
                <Info />
                {backend || "Connecting…"} · Revision {d.revision}
              </div>
              <p>
                Open the same link in another tab to coordinate. Create a
                separate sample drive for a fresh walkthrough.
              </p>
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
              <button
                className="outline fill"
                onClick={() => {
                  location.search = "drive=drive-" + crypto.randomUUID();
                }}
              >
                Start a fresh demo drive
              </button>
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
              <button className="primary fill">Apply filters</button>
            </form>
          )}
          {(modal === "list" || modal === "request") && (
            <Entry
              request={modal === "request"}
              busy={!ready}
              submit={(a) =>
                void mutate(
                  a,
                  a.op === "list" ? "Pickup listed." : "Request added.",
                  a.op === "list" ? 0 : 2,
                )
              }
            />
          )}
          {modal === "bag" && b && bagContent(b)}
          {modal === "need" && n && needContent(n)}
          {modal === "receive" && receipt && n && (
            <>
              <div className="overline">Shelter desk · {n.area}</div>
              <h2>Confirm handover</h2>
              <p>
                Have you received {count} {n.kind.toLowerCase()} from{" "}
                {receipt.owner} at {n.name}?
              </p>
              <button
                className="primary fill"
                disabled={!ready || receipt.changed}
                onClick={() =>
                  mutate(
                    {
                      op: "receive",
                      actor: shelter,
                      id: receipt.id,
                      stop: n.id,
                      qty: count,
                    },
                    "Receipt saved. Shelter totals updated.",
                  )
                }
              >
                Confirm received
              </button>
            </>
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
                  "Request updated. Check My runs for route changes.",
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
