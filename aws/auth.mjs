import { randomBytes, createHash, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { profile } from "./service.mjs";

const derive = promisify(scrypt);
const digest = (text) => createHash("sha256").update(text).digest("hex");
const cookieName = "br_session";
const lifetime = 12 * 60 * 60;
function sessionKey(cookie) {
  const token = cookie?.match(
    /(?:^|;\s*)br_session=([a-f0-9]{64})(?:;|$)/,
  )?.[1];
  return token ? "session:" + digest(token) : null;
}
export async function currentMember(storage, cookie) {
  const key = sessionKey(cookie);
  if (!key) return;
  const session = await storage.read(key);
  if (session?.expires > Date.now() / 1000) return session.member;
}
function cookieHeader(token, secure) {
  return (
    cookieName +
    "=" +
    token +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    (token ? lifetime : 0) +
    (secure ? "; Secure" : "")
  );
}
function json(body, statusCode = 200, cookie) {
  return {
    statusCode,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
      ...(cookie ? { "set-cookie": cookie } : {}),
    },
    body: JSON.stringify(body),
  };
}
export async function sessionRequest(storage, method, body, cookie, secure) {
  if (method === "GET")
    return json({
      provider: "local",
      member: await currentMember(storage, cookie),
    });
  if (method !== "POST" || body.length > 2000)
    return json({ error: "Invalid request." }, 400);
  let input;
  try {
    input = JSON.parse(body);
  } catch {
    return json({ error: "Invalid request." }, 400);
  }
  const { op, username, password } = input || {};
  if (op === "logout") {
    const key = sessionKey(cookie);
    const previous = key && (await storage.read(key));
    if (previous?.member)
      await storage.save(key, previous.revision, {
        revision: previous.revision + 1,
        expires: 1,
      });
    return json({ provider: "local" }, 200, cookieHeader("", secure));
  }
  if (
    !["register", "login"].includes(op) ||
    typeof username !== "string" ||
    !/^[a-z0-9_.-]{3,35}$/i.test(username) ||
    typeof password !== "string" ||
    password.length < 10 ||
    password.length > 128
  )
    return json(
      {
        error:
          "Use a 3–35 character username and a password of 10–128 characters.",
      },
      400,
    );
  const key = "account:" + digest(username.toLowerCase());
  const account = await storage.read(key);
  const salt = account?.salt || randomBytes(16).toString("hex");
  if (account?.lockUntil > Date.now())
    return json(
      { error: "Too many attempts. Try again in a few minutes." },
      429,
    );
  const hash = await derive(password, salt, 64, {
    N: 32768,
    r: 8,
    p: 3,
    maxmem: 64 * 1024 * 1024,
  });
  let member;
  if (op === "register") {
    try {
      member = profile(input, crypto.randomUUID());
    } catch (error) {
      return json({ error: error.message }, 400);
    }
    if (
      account ||
      !(await storage.save(key, -1, {
        revision: 1,
        member,
        salt,
        hash: hash.toString("hex"),
      }))
    )
      return json(
        { error: "This username is taken. Sign in or choose another." },
        409,
      );
  } else {
    if (!account || !timingSafeEqual(hash, Buffer.from(account.hash, "hex"))) {
      if (account) {
        const attempts = (account.attempts || 0) + 1;
        await storage.save(key, account.revision, {
          ...account,
          revision: account.revision + 1,
          attempts: attempts % 6,
          lockUntil: attempts >= 6 ? Date.now() + 300000 : 0,
        });
      }
      return json({ error: "Check your username and password." }, 401);
    }
    if (account.attempts)
      await storage.save(key, account.revision, {
        ...account,
        revision: account.revision + 1,
        attempts: 0,
      });
    member = account.member;
  }
  const token = randomBytes(32).toString("hex");
  const expires = Math.floor(Date.now() / 1000) + lifetime;
  if (
    !(await storage.save("session:" + digest(token), -1, {
      revision: 1,
      member,
      expires,
    }))
  )
    return json({ error: "Please sign in again." }, 409);
  return json({ provider: "local", member }, 200, cookieHeader(token, secure));
}
