import { env } from "cloudflare:workers";
import { respond, type Store } from "../../service";
import type { Drive } from "../../drive";
import { getChatGPTUser } from "../../chatgpt-auth";
import { readMember } from "../../siteMember";
export const dynamic = "force-dynamic";

async function handle(request: Request) {
  const db = env.DB!;
  const store: Store = {
    async read(id) {
      const row = await db
        .prepare("SELECT data FROM drives WHERE id = ?")
        .bind(id)
        .first<{ data: string }>();
      return row ? (JSON.parse(row.data) as Drive) : null;
    },
    async save(id, previous, d) {
      const json = JSON.stringify(d);
      const statement =
        previous === -1
          ? db
              .prepare(
                "INSERT OR IGNORE INTO drives (id,revision,data) VALUES (?,?,?)",
              )
              .bind(id, d.revision, json)
          : db
              .prepare(
                "UPDATE drives SET revision=?, data=? WHERE id=? AND revision=?",
              )
              .bind(d.revision, json, id, previous);
      return (await statement.run()).meta.changes === 1;
    },
  };
  const id = new URL(request.url).searchParams.get("drive") || "main";
  if (
    id === "team" &&
    request.method === "POST" &&
    !request.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response("JSON required", { status: 415 });
  const member =
    id === "team" ? await readMember(await getChatGPTUser()) : undefined;
  const result = await respond(
    store,
    id,
    request.method === "POST" ? await request.text() : undefined,
    "Sites · D1",
    undefined,
    member,
    request.headers.get("x-practice-role"),
    request.headers.get("x-member-id"),
  );
  return new Response(result.body, {
    status: result.status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}
export { handle as GET, handle as POST };
