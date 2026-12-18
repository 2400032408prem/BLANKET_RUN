import { env } from "cloudflare:workers";
import type { Member } from "./drive";
export async function readMember(
  user: { userId: string } | null,
): Promise<Member | undefined> {
  if (!user) return undefined;
  const row = await env
    .DB!.prepare("SELECT data FROM drives WHERE id=?")
    .bind("profile:" + user.userId)
    .first<{ data: string }>();
  return row ? JSON.parse(row.data) : undefined;
}
