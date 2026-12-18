import { useState } from "react";
import { Play, Check, Route, ShieldCheck, RefreshCcw } from "lucide-react";
import {
  type Drive,
  type Action,
  seed,
  match,
  volunteers,
  shelter,
  counts,
  destination,
} from "./drive";
import { api, errorText } from "./client";

export function Drill({ backend }: { backend: string }) {
  const [room, setRoom] = useState(() => "demo-" + crypto.randomUUID());
  const [d, set] = useState<Drive>(() => seed(true));
  const [step, setStep] = useState(0);
  const [working, busy] = useState(false);
  const [failure, error] = useState("");
  const bag = d.bags[0];
  const names = volunteers.slice(0, 2);
  const titles = [
    "One bag, two volunteers",
    "One pickup confirmed",
    "A donation changes the route",
    "Two shelters, one pickup",
  ];
  const prompts = [
    "Race both claims",
    "Pick up and log 8 more blankets",
    "Accept route and confirm both stops",
    "Try again",
  ];
  const run = async () => {
    busy(true);
    error("");
    let state = d;
    async function send(action: Action) {
      state = (await api(room, action, state)).data;
      set(state);
    }
    try {
      if (step === 0) {
        const plan = JSON.stringify(match(state, state.bags[0]));
        const results = await Promise.allSettled(
          names.map((actor) =>
            api(room, { op: "claim", id: "b1", plan, actor }, state),
          ),
        );
        const won = results.filter((r) => r.status === "fulfilled");
        const lost = results.find((r) => r.status === "rejected");
        if (
          won.length !== 1 ||
          !lost ||
          !errorText(lost.reason).includes("Already claimed")
        ) {
          setRoom("demo-" + crypto.randomUUID());
          throw new Error(
            lost
              ? errorText(lost.reason)
              : "Could not verify a single winner. Retry the race.",
          );
        }
        set(won[0].value.data);
      }
      if (step === 1) {
        if (bag.phase === "reserved")
          await send({ op: "pickup", actor: bag.owner, id: bag.id });
        await send({ op: "direct", actor: shelter, id: "n1", qty: 8 });
      }
      if (step === 2) {
        if (bag.changed)
          await send({
            op: "ack",
            actor: bag.owner,
            id: bag.id,
            plan: JSON.stringify(bag.stops),
          });
        for (const stop of bag.stops)
          await send({
            op: "receive",
            actor: shelter,
            id: bag.id,
            stop: stop.id,
            qty: stop.qty,
          });
      }
      if (step === 3) {
        setRoom("demo-" + crypto.randomUUID());
        set(seed(true));
      }
      setStep((step + 1) % 4);
    } catch (e) {
      error(errorText(e));
      try {
        const snapshot = (await api(room)).data;
        if (step > 0) set(snapshot);
      } catch {}
    } finally {
      busy(false);
    }
  };
  return (
    <>
      <div className="overline">Live simulation · {step + 1} of 4</div>
      <h2>{titles[step]}</h2>
      <p>
        {
          [
            "Asha and Ravi both see the same six blankets. Send their claims to the server at the same time. This uses a separate practice drive.",
            "Only " +
              bag.owner +
              " reserved the six blankets. Now a donor brings eight directly to Yamuna while the volunteer is travelling.",
            "Yamuna only needs two more. The other four blankets can go to Raahat. The volunteer reviews the change before either shelter confirms delivery.",
            "All six blankets reached a shelter. Both targets are met, including the eight direct donations.",
          ][step]
        }
      </p>
      {step < 2 ? (
        <div className="race">
          {names.map((name) => (
            <div key={name}>
              <span className="avatar">{initials(name)}</span>
              <strong>{name}</strong>
              <small className={bag.owner === name ? "success" : ""}>
                {step === 0
                  ? "Ready to claim"
                  : bag.owner === name
                    ? "6 reserved"
                    : "Claim blocked"}
              </small>
            </div>
          ))}
        </div>
      ) : (
        <div className="note">
          <Route size={20} />
          <span>
            {step === 2
              ? bag.stops
                  .map((s) => s.qty + " to " + destination(d, s.id).name)
                  .join(" · ")
              : "6 delivered · 0 duplicated · 0 left over"}
          </span>
        </div>
      )}
      {d.needs.map((n) => (
        <div className="checkline" key={n.id}>
          <div>
            <strong>{n.name}</strong>
            <small>
              {n.received} received ·{" "}
              {counts(d, n).travel + counts(d, n).reserved} assigned
            </small>
          </div>
          <b>
            {counts(d, n).open
              ? counts(d, n).open + " open"
              : n.received === n.target
                ? "Complete"
                : "Covered"}
          </b>
        </div>
      ))}
      <small className="caption">
        <ShieldCheck size={17} />
        {backend}
        {backend.includes("Sites") ? " · Cedar in browser" : ""}
      </small>
      {failure && <p role="alert">{failure}</p>}
      <button className="primary fill" disabled={working} onClick={run}>
        {step === 3 ? <RefreshCcw /> : step === 0 ? <Play /> : <Check />}
        {working ? "Updating…" : prompts[step]}
      </button>
    </>
  );
}
export const initials = (name: string) =>
  name
    .split(" ")
    .map((word) => word[0])
    .join("");
