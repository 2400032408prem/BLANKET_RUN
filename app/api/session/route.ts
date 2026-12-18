import { env } from "cloudflare:workers";
import {
  getChatGPTUser,
  chatGPTSignInPath,
  chatGPTSignOutPath,
} from "../../chatgpt-auth";
import { readMember } from "../../siteMember";
import { Problem, profile } from "../../drive";
export const dynamic = "force-dynamic";
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
export async function GET() {
  const user = await getChatGPTUser();
  return reply({
    provider: "sites",
    signedIn: !!user,
    member: await readMember(user),
    login: chatGPTSignInPath("/"),
    logout: chatGPTSignOutPath("/"),
  });
}
export async function POST(req: Request) {
  const user = await getChatGPTUser();
  if (!user) return reply({ error: "Sign in with ChatGPT first." }, 401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return reply({ error: "Invalid profile." }, 400);
  try {
    const data = profile(
      (await req.json()) as Partial<ReturnType<typeof profile>>,
      crypto.randomUUID(),
    );
    const saved = await env
      .DB!.prepare(
        "INSERT OR IGNORE INTO drives (id,revision,data) VALUES (?,1,?)",
      )
      .bind("profile:" + user.userId, JSON.stringify(data))
      .run();
    if (!saved.meta.changes)
      return reply(
        { error: "This account already has a profile. Reload to sign in." },
        409,
      );
    return GET();
  } catch (error) {
    return reply(
      {
        error:
          error instanceof Problem
            ? error.message
            : "Unable to save your profile.",
      },
      400,
    );
  }
}
