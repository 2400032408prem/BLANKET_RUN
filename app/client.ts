import { type Drive, type Action, type Member } from "./drive";
import { policyInput } from "./service";

type ResponseData = { data: Drive; backend: string };
let backend = "";
let engine: Promise<any> | undefined;
async function cedar() {
  const path = "/cedar/cedar_wasm.js";
  engine ??= import(/* @vite-ignore */ path).then(async (cedar) => {
    await cedar.default();
    return cedar;
  });
  try {
    return await engine;
  } catch {
    engine = undefined;
    throw new Error(
      "The permission engine could not load. Check your connection and retry.",
    );
  }
}
export async function api(
  room: string,
  action?: Action,
  snapshot?: Drive,
  member?: Member,
): Promise<ResponseData> {
  if (action && snapshot && backend.startsWith("Sites")) {
    const auth = await cedar();
    const answer = auth.isAuthorized(policyInput(snapshot, action, member));
    if (answer.response?.decision !== "allow")
      throw new Error("Cedar denied this action for the selected profile.");
  }
  const response = await fetch("/api/drive?drive=" + encodeURIComponent(room), {
    method: action ? "POST" : "GET",
    cache: "no-store",
    headers: {
      ...(action ? { "Content-Type": "application/json" } : {}),
      ...(room === "team" && member ? { "x-member-id": member.id } : {}),
      ...(room.startsWith("practice-") && member
        ? { "x-practice-role": member.id }
        : {}),
    },
    body: action
      ? JSON.stringify({ key: crypto.randomUUID(), ...action })
      : undefined,
  });
  if (!response.headers.get("content-type")?.includes("json"))
    throw new Error("Unable to connect to the drive.");
  const result = (await response.json()) as ResponseData & { error?: string };
  if (response.status === 401 && room === "team")
    window.dispatchEvent(new Event("session-ended"));
  if (!response.ok) throw new Error(result.error || "Please try again.");
  backend = result.backend;
  if (!action && backend.startsWith("Sites")) void cedar().catch(() => {});
  return result;
}
export const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Please try again.";
