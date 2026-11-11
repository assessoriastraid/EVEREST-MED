import type { VercelRequest, VercelResponse } from "@vercel/node";

const projectUrl =
  process.env.VITE_SUPABASE_URL || "https://jsdqgfuzhsupflcmgbdc.supabase.co";
const publicKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function reply(res: VercelResponse, status: number, body: unknown) {
  res.status(status).json(body);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!publicKey) return reply(res, 500, { error: "Supabase não configurado." });
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith("Bearer "))
    return reply(res, 401, { error: "Login necessário." });

  const headers = {
    apikey: publicKey,
    Authorization: authorization,
    "Content-Type": "application/json",
  };
  const endpoint = `${projectUrl}/rest/v1/study_states?select=data&limit=1`;

  try {
    const identity = await fetch(`${projectUrl}/auth/v1/user`, { headers });
    if (!identity.ok) return reply(res, 401, { error: "Login necessário." });
    const user = (await identity.json()) as { id?: string };
    if (!user.id) return reply(res, 401, { error: "Login necessário." });
    if (req.method === "GET") {
      const response = await fetch(endpoint, { headers });
      if (!response.ok) return reply(res, response.status, { error: "load" });
      const rows = (await response.json()) as { data?: unknown }[];
      return reply(res, 200, rows[0]?.data ?? {});
    }
    if (req.method === "POST") {
      const response = await fetch(`${projectUrl}/rest/v1/study_states`, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ user_id: user.id, data: req.body }),
      });
      if (!response.ok) return reply(res, response.status, { error: "save" });
      return reply(res, 200, { ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return reply(res, 405, { error: "method" });
  } catch {
    return reply(res, 502, { error: "Supabase indisponível." });
  }
}
