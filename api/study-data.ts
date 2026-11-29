import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isEverestAccount } from "../shared/everests.js";

const projectUrl = "https://abmsupxfkeicsvzyuxkd.supabase.co";
const publicKey = "sb_publishable_vDYTjvReXaSRUVkJM_XOPw_JkEjiDxf";

function reply(res: VercelResponse, status: number, body: unknown) {
  res.status(status).json(body);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer "))
    return reply(res, 401, { error: "Login necessário." });

  const headers = {
    apikey: publicKey,
    Authorization: authorization,
    "Content-Type": "application/json",
  };
  try {
    const identity = await fetch(`${projectUrl}/auth/v1/user`, { headers });
    if (!identity.ok) return reply(res, 401, { error: "Login necessário." });
    const user = (await identity.json()) as { id?: string };
    if (!user.id) return reply(res, 401, { error: "Login necessário." });
    const endpoint = new URL("/rest/v1/study_states", projectUrl);
    endpoint.searchParams.set("user_id", `eq.${user.id}`);
    if (req.method === "GET") {
      endpoint.searchParams.set("select", "data,updated_at");
      const response = await fetch(endpoint, { headers });
      if (!response.ok) return reply(res, response.status, { error: "load" });
      const rows = (await response.json()) as {
        data?: unknown;
        updated_at: string;
      }[];
      res.setHeader("ETag", `"${rows[0]?.updated_at ?? "new"}"`);
      return reply(res, 200, rows[0]?.data ?? {});
    }
    if (req.method === "POST") {
      const match = req.headers["if-match"];
      if (typeof match !== "string" || !/^"[^"]+"$/.test(match))
        return reply(res, 428, {
          error: "Atualize o aplicativo antes de salvar.",
        });
      if (!isEverestAccount(req.body))
        return reply(res, 400, { error: "Dados de estudo inválidos." });
      const revision = match.slice(1, -1);
      const isNew = revision === "new";
      const previousTime = isNew ? 0 : Date.parse(revision);
      if (!Number.isFinite(previousTime))
        return reply(res, 400, { error: "Versão dos dados inválida." });
      const updatedAt = new Date(
        Math.max(Date.now(), previousTime + 1),
      ).toISOString();
      endpoint.searchParams.set("select", "updated_at");
      if (isNew) endpoint.searchParams.delete("user_id");
      else endpoint.searchParams.set("updated_at", `eq.${revision}`);
      const response = await fetch(endpoint, {
        method: isNew ? "POST" : "PATCH",
        headers: {
          ...headers,
          Prefer: isNew
            ? "resolution=ignore-duplicates,return=representation"
            : "return=representation",
        },
        body: JSON.stringify({
          ...(isNew ? { user_id: user.id } : {}),
          data: req.body,
          updated_at: updatedAt,
        }),
      });
      if (!response.ok) {
        const details = await response.text();
        return reply(res, response.status, {
          error: "save",
          details: details.slice(0, 500),
        });
      }
      const rows = (await response.json()) as { updated_at: string }[];
      if (!rows[0])
        return reply(res, 412, { error: "Os dados mudaram em outra tela." });
      res.setHeader("ETag", `"${rows[0].updated_at}"`);
      return reply(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return reply(res, 405, { error: "method" });
  } catch {
    return reply(res, 502, { error: "Supabase indisponível." });
  }
}
