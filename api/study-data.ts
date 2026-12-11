import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isDeepStrictEqual } from "node:util";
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
      if (!isEverestAccount(req.body))
        return reply(res, 400, { error: "Dados de estudo inválidos." });
      const match = req.headers["if-match"];
      if (match == null)
        return reply(res, 428, { error: "Leia a versão atual antes de salvar." });
      const version = typeof match === "string"
        ? /^(?:W\/)?"([^"]+)"$/.exec(match.trim())?.[1]
        : undefined;
      if (match != null && (!version || (version !== "new" && !Number.isFinite(Date.parse(version)))))
        return reply(res, 400, { error: "Versão dos dados inválida." });
      const updating = version != null && version !== "new";
      const updatedAt = new Date(updating ? Math.max(Date.now(), Date.parse(version) + 1) : Date.now()).toISOString();
      endpoint.searchParams.set("select", "updated_at");
      if (updating) endpoint.searchParams.set("updated_at", `eq.${version}`);
      else endpoint.searchParams.delete("user_id");
      const response = await fetch(endpoint, {
        method: updating ? "PATCH" : "POST",
        headers: {
          ...headers,
          Prefer: "return=representation",
        },
        body: JSON.stringify(updating ? { data: req.body, updated_at: updatedAt } : {
          user_id: user.id,
          data: req.body,
          updated_at: updatedAt,
        }),
      });
      const alreadyInserted = version === "new" && response.status === 409;
      if (!response.ok && !alreadyInserted) {
        const details = await response.text();
        return reply(res, response.status, {
          error: "save",
          details: details.slice(0, 500),
        });
      }
      const rows = alreadyInserted ? [] : (await response.json()) as { updated_at: string }[];
      let savedVersion = rows[0]?.updated_at;
      if (!savedVersion && version != null) {
        endpoint.searchParams.delete("updated_at");
        endpoint.searchParams.set("user_id", `eq.${user.id}`);
        endpoint.searchParams.set("select", "data,updated_at");
        const lookup = await fetch(endpoint, { headers });
        if (!lookup.ok) return reply(res, lookup.status, { error: "save" });
        const [current] = (await lookup.json()) as { data?: unknown; updated_at: string }[];
        // A retry may arrive after the original response was lost.
        if (current && isDeepStrictEqual(current.data, req.body)) savedVersion = current.updated_at;
        else return reply(res, 412, { error: "Outra tela salvou estes dados antes." });
      }
      if (!savedVersion) return reply(res, 502, { error: "save" });
      res.setHeader("ETag", `"${savedVersion}"`);
      return reply(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return reply(res, 405, { error: "method" });
  } catch {
    return reply(res, 502, { error: "Supabase indisponível." });
  }
}
