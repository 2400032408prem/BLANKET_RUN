import { apply, type Drive, type Action, seed, Problem, roleOf } from "./drive";

export interface Store {
  read(id: string): Promise<Drive | null>;
  save(id: string, previous: number, drive: Drive): Promise<boolean>;
}
export const policies = `
permit(principal, action == Action::"claim", resource)
when { context.role == "Volunteer" };
permit(principal, action in [Action::"pickup",Action::"ack",Action::"release",Action::"return"], resource)
when { context.role == "Volunteer" && context.assigned };
permit(principal, action in [Action::"request",Action::"adjust",Action::"direct",Action::"receive"], resource)
when { context.role == "Shelter" };
permit(principal, action == Action::"list", resource)
when { context.role == "Collection" };
`;
export function policyInput(d: Drive, a: Action) {
  const owner = d.bags.find((b) => b.id === a.id)?.owner;
  return {
    principal: { type: "User", id: a.actor },
    action: { type: "Action", id: a.op },
    resource: { type: "Record", id: a.id || "new" },
    context: { role: roleOf(a.actor), assigned: !!owner && owner === a.actor },
    policies: { staticPolicies: policies },
    entities: [],
  };
}
export async function processDrive(
  store: Store,
  id: string,
  a?: Action,
  authorize?: (input: ReturnType<typeof policyInput>) => boolean,
) {
  if (!/^(main|(?:demo|drive)-[a-f0-9-]{36})$/.test(id))
    throw new Problem("Invalid drive.", 400);
  if (
    a &&
    (typeof a.op !== "string" ||
      typeof a.key !== "string" ||
      !/^[a-f0-9-]{36}$/.test(a.key))
  )
    throw new Problem("Check the action and retry.", 400);
  for (let attempt = 0; attempt < 6; attempt++) {
    const old = await store.read(id);
    const d = old ?? seed(id.startsWith("demo-"));
    if (!a) return d;
    if (d.recent.includes(a.key!)) return d;
    if (authorize && !authorize(policyInput(d, a)))
      throw new Problem(
        "Cedar denied this action for the selected profile.",
        403,
      );
    const previous = old ? old.revision : -1;
    apply(d, a);
    // One compare-and-swap covers inventory, allocations, receipt and the audit event.
    if (await store.save(id, previous, d)) return d;
  }
  throw new Problem("Several people updated this drive. Try again.");
}
export async function respond(
  store: Store,
  id: string,
  body: string | undefined,
  backend: string,
  authorize?: Parameters<typeof processDrive>[3],
) {
  try {
    if (
      body !== undefined &&
      (body.length > 2400 || !body.trim().startsWith("{"))
    )
      throw new Problem("Invalid input.", 400);
    const data = await processDrive(
      store,
      id,
      body === undefined ? undefined : JSON.parse(body),
      authorize,
    );
    return { status: 200, body: JSON.stringify({ data, backend }) };
  } catch (error) {
    if (error instanceof Problem)
      return {
        status: error.status,
        body: JSON.stringify({ error: error.message }),
      };
    if (error instanceof SyntaxError)
      return {
        status: 400,
        body: JSON.stringify({ error: "Invalid request." }),
      };
    console.error(error);
    return {
      status: 503,
      body: JSON.stringify({
        error: "Drive temporarily unavailable. Please retry.",
      }),
    };
  }
}
