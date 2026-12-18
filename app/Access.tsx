import { useState, type FormEvent } from "react";
import {
  CirclePlay,
  MapPin,
  UserRound,
  Check,
  ShieldCheck,
  ChevronRight,
  Truck,
  HouseHeart,
  Package,
} from "lucide-react";
import { areas, type Member, practicePeople } from "./drive";
import { errorText } from "./client";

export type UserSession = {
  provider: "sites" | "local";
  member?: Member;
  signedIn?: boolean;
  login?: string;
  logout?: string;
};
export const labels = {
  Volunteer: "Volunteer",
  Collection: "Collection point",
  Shelter: "Shelter",
};
export const roles = ["Volunteer", "Collection", "Shelter"] as const;
export const roleIcons = [Truck, Package, HouseHeart];
const descriptions = [
  "Claim a pickup, plan your route and deliver supplies.",
  "List packed donations and verify each pickup.",
  "Request essentials and confirm deliveries.",
];
export async function account(
  data?: Record<string, unknown>,
): Promise<UserSession> {
  const res = await fetch(
    "/api/session",
    data
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        }
      : { cache: "no-store" },
  );
  const result = (await res.json()) as UserSession & { error?: string };
  if (!res.ok)
    throw new Error(result.error || "Unable to access your account.");
  return result;
}

export function SignIn({
  session,
  initial,
  done,
}: {
  session: UserSession;
  initial?: Member["role"];
  done: (s: UserSession) => void;
}) {
  const [create, toggle] = useState(!!initial || session.provider === "sites");
  const [role, choose] = useState<Member["role"]>(initial || "Volunteer");
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const hosted = session.provider === "sites";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    wait(true);
    fail("");
    try {
      done(await account({ ...data, role, op: create ? "register" : "login" }));
    } catch (err) {
      fail(errorText(err));
    } finally {
      wait(false);
    }
  }
  if (hosted && !session.signedIn)
    return (
      <>
        <h2>Sign in to Blanket Run</h2>
        <p>
          Your ChatGPT account identifies you on this private site. Once signed
          in, choose your role in the drive.
        </p>
        <a
          className="primary fill linkButton"
          href={session.login}
          target="_top"
        >
          Continue with ChatGPT
        </a>
      </>
    );
  return (
    <form onSubmit={submit}>
      <div className="overline">Delhi Winter Drive</div>
      <h2>
        {create
          ? hosted
            ? "Complete your profile"
            : "Create your account"
          : "Welcome back"}
      </h2>
      {hosted && (
        <p>
          You’re signed in with ChatGPT. Choose a role for your account. You can
          try all roles in practice.
        </p>
      )}
      {create && (
        <>
          <label>
            My role
            <select
              value={role}
              onChange={(e) => choose(e.target.value as Member["role"])}
            >
              {roles.map((r) => (
                <option key={r} value={r}>
                  {labels[r]}
                </option>
              ))}
            </select>
          </label>
          <label>
            {role === "Volunteer" ? "Your name" : labels[role] + " name"}
            <input
              name="name"
              minLength={2}
              maxLength={60}
              required
              autoComplete={role === "Volunteer" ? "name" : "organization"}
              placeholder={
                role === "Volunteer" ? "Full name" : "Enter the location name"
              }
            />
          </label>
          <label>
            {role === "Volunteer" ? "Starting neighbourhood" : "Neighbourhood"}
            <select name="area" required defaultValue="">
              <option value="" disabled>
                Choose an area in Delhi
              </option>
              {Object.keys(areas)
                .sort()
                .map((a) => (
                  <option key={a}>{a}</option>
                ))}
            </select>
          </label>
        </>
      )}
      {!hosted && (
        <>
          <label>
            Username
            <input
              name="username"
              required
              autoComplete="username"
              pattern="[a-zA-Z0-9_.\-]{3,35}"
              placeholder="e.g. asha.verma"
              title="3 to 35 letters, digits, dots, underscores or hyphens"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              required
              type="password"
              autoComplete={create ? "new-password" : "current-password"}
              minLength={10}
              maxLength={128}
              placeholder="At least 10 characters"
            />
          </label>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary fill" disabled={busy}>
        {busy
          ? "One moment…"
          : create
            ? hosted
              ? "Join the drive"
              : "Create account"
            : "Sign in"}
      </button>
      {!hosted && (
        <button
          className="text fill"
          type="button"
          onClick={() => {
            toggle(!create);
            fail("");
          }}
        >
          {create
            ? "Already registered? Sign in"
            : "New here? Create an account"}
        </button>
      )}
    </form>
  );
}

export function Welcome({
  session,
  open,
  practice,
  drill,
  loadingError,
}: {
  session?: UserSession;
  open: (role?: Member["role"]) => void;
  practice: (p: Member) => void;
  drill: () => void;
  loadingError: string;
}) {
  return (
    <div className="welcome">
      <header>
        <div className="shell top">
          <div className="brand">
            <img src="/favicon.svg" alt="" />
            Blanket Run
          </div>
          <div className="actions">
            <button className="outline demo" onClick={drill}>
              <CirclePlay />
              Run demo
            </button>
            <button
              className="primary"
              disabled={!session}
              onClick={() => open()}
            >
              <UserRound />
              {session?.member ? "My dashboard" : "Sign in"}
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <section className="hero intro">
          <div className="scene" />
          <div className="heroContent">
            <div className="location">
              <MapPin /> New Delhi, India
            </div>
            <h1>Delhi Winter Drive</h1>
            <p>
              Help blankets and jackets reach the shelters that need them
              tonight.
            </p>
          </div>
        </section>
        {loadingError && (
          <div className="note">
            {loadingError}{" "}
            <button onClick={() => location.reload()}>Retry</button>
          </div>
        )}
        <div className="choose">
          <h2>How would you like to help?</h2>
        </div>
        <div className="roleCards">
          {roles.map((r, i) => {
            const person = practicePeople.find((p) => p.role === r)!;
            return (
              <article key={r}>
                <div className="illustration">
                  <div style={{ backgroundPosition: i * 50 + "% center" }} />
                </div>
                <div className="roleContent">
                  <h3>{labels[r]}</h3>
                  <p>{descriptions[i]}</p>
                  <div className="roleButtons">
                    {(!session?.member || session.member.role === r) && (
                      <button
                        className="primary"
                        disabled={!session}
                        onClick={() => open(r)}
                      >
                        {session?.member
                          ? "My dashboard"
                          : r === "Volunteer"
                            ? "Join as volunteer"
                            : r === "Shelter"
                              ? "Register shelter"
                              : "Register point"}
                      </button>
                    )}
                    <button className="text" onClick={() => practice(person)}>
                      Try demo
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
        <div className="footnote">
          <ShieldCheck />
          Each pickup and delivery uses a one-time handover code.
        </div>
      </main>
    </div>
  );
}

export function Switcher({
  member,
  change,
}: {
  member: Member;
  change: (p: Member) => void;
}) {
  return (
    <>
      <div className="overline">Practice drive</div>
      <h2>Switch roles</h2>
      <p>
        Use the same practice link in another tab to play both sides of a
        handover.
      </p>
      {practicePeople.map((p) => {
        const Icon = roleIcons[roles.indexOf(p.role)];
        return (
          <button className="person" key={p.id} onClick={() => change(p)}>
            <span className="avatar">
              <Icon />
            </span>
            <span>
              {p.name}
              <small>
                {labels[p.role]} · {p.area}
              </small>
            </span>
            {member.id === p.id ? <Check /> : <ChevronRight />}
          </button>
        );
      })}
    </>
  );
}
