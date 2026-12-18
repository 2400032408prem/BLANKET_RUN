import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { route } from "./handler.mjs";

const db = new DatabaseSync(process.env.BLANKET_DB || "drives.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS drives (id TEXT PRIMARY KEY, revision INTEGER, data TEXT)",
);
const local = {
  async read(id) {
    const row = db.prepare("SELECT data FROM drives WHERE id=?").get(id);
    return row ? JSON.parse(row.data) : null;
  },
  async save(id, previous, d) {
    const json = JSON.stringify(d);
    const change =
      previous === -1
        ? db
            .prepare("INSERT OR IGNORE INTO drives VALUES (?,?,?)")
            .run(id, d.revision, json)
        : db
            .prepare(
              "UPDATE drives SET revision=?,data=? WHERE id=? AND revision=?",
            )
            .run(d.revision, json, id, previous);
    return change.changes === 1;
  },
};
const port = Number(process.env.BLANKET_PORT || 4173);
createServer(async (req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let body = "";
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 3000) {
      res.writeHead(413).end();
      return;
    }
  }
  const result = await route(
    req.method,
    url.pathname,
    url.searchParams.get("drive"),
    body,
    local,
    "Local · SQLite · Cedar",
    req.headers,
    false,
  );
  res.writeHead(result.statusCode, result.headers);
  res.end(
    result.isBase64Encoded ? Buffer.from(result.body, "base64") : result.body,
  );
}).listen(port, "127.0.0.1", () =>
  console.log("Blanket Run at http://127.0.0.1:" + port),
);
