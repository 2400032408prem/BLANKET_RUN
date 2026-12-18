import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
} from "@aws-sdk/client-dynamodb";
import { readFileSync } from "node:fs";
import { isAuthorized } from "@cedar-policy/cedar-wasm/nodejs";
import { respond } from "./service.mjs";
import { currentMember, sessionRequest } from "./auth.mjs";

const client = new DynamoDBClient({});
const TableName = process.env.DRIVES;
export const store = {
  async read(id) {
    const { Item } = await client.send(
      new GetItemCommand({
        TableName,
        Key: { id: { S: id } },
        ConsistentRead: true,
      }),
    );
    return Item ? JSON.parse(Item.data.S) : null;
  },
  async save(id, previous, drive) {
    const item = {
      id: { S: id },
      revision: { N: String(drive.revision) },
      data: { S: JSON.stringify(drive) },
    };
    if (drive.expires) item.expires = { N: String(drive.expires) };
    if (id.startsWith("demo-") || id.startsWith("practice-"))
      item.expires = { N: String(Math.floor(Date.now() / 1000) + 86400) };
    try {
      await client.send(
        new PutItemCommand({
          TableName,
          Item: item,
          ConditionExpression:
            previous < 0 ? "attribute_not_exists(id)" : "revision = :previous",
          ExpressionAttributeValues:
            previous < 0 ? undefined : { ":previous": { N: String(previous) } },
        }),
      );
      return true;
    } catch (error) {
      if (error.name === "ConditionalCheckFailedException") return false;
      throw error;
    }
  },
};
export function authorize(input) {
  const answer = isAuthorized(input);
  if (answer.type !== "success")
    throw new Error("Cedar policy evaluation failed");
  return answer.response.decision === "allow";
}
const types = {
  html: "text/html; charset=utf-8",
  css: "text/css",
  js: "text/javascript",
  woff2: "font/woff2",
  webp: "image/webp",
  svg: "image/svg+xml",
  txt: "text/plain",
};
export async function route(
  method,
  path,
  id,
  body,
  storage = store,
  backend = "AWS Lambda · DynamoDB · Cedar",
  headers = {},
  secure = true,
) {
  if (
    method === "POST" &&
    (path === "/api/session" || id === "team") &&
    !headers["content-type"]?.startsWith("application/json")
  )
    return { statusCode: 415, body: "JSON required" };
  if (path === "/api/session")
    return sessionRequest(storage, method, body, headers.cookie, secure);
  if (path === "/api/drive" && (method === "GET" || method === "POST")) {
    const result = await respond(
      storage,
      id || "main",
      method === "POST" ? body : undefined,
      backend,
      authorize,
      id === "team" ? await currentMember(storage, headers.cookie) : undefined,
      headers["x-practice-role"],
      headers["x-member-id"],
    );
    return {
      statusCode: result.status,
      headers: {
        "content-type": "application/json",
        "cache-control": "no-store",
      },
      body: result.body,
    };
  }
  const file = path === "/" ? "index.html" : path.slice(1);
  const ext = file.split(".").pop();
  if (
    method === "GET" &&
    /^[a-zA-Z0-9-]+\.[a-z0-9]+$/.test(file) &&
    Object.hasOwn(types, ext)
  ) {
    try {
      const data = readFileSync(new URL("./web/" + file, import.meta.url));
      return {
        statusCode: 200,
        headers: { "content-type": types[ext], "cache-control": "no-cache" },
        isBase64Encoded: true,
        body: data.toString("base64"),
      };
    } catch {}
  }
  return { statusCode: 404, body: "Not found" };
}
export async function handler(event) {
  const body = event.isBase64Encoded
    ? Buffer.from(event.body, "base64").toString()
    : event.body;
  const response = await route(
    event.requestContext.http.method,
    event.rawPath,
    event.queryStringParameters?.drive,
    body || "",
    store,
    undefined,
    {
      ...event.headers,
      cookie: event.cookies?.join("; ") || event.headers?.cookie,
    },
  );
  if (response.headers?.["set-cookie"]) {
    response.cookies = [response.headers["set-cookie"]];
    delete response.headers["set-cookie"];
  }
  return response;
}
