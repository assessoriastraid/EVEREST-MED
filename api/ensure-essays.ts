import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const project = "https://abmsupxfkeicsvzyuxkd.supabase.co";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Método inválido." });
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const journeyId = req.body?.journeyId;
  if (!token || typeof journeyId !== "string" || !journeyId || journeyId.length > 120)
    return res.status(400).json({ error: "Jornada inválida." });
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return res.status(503).json({ error: "Configuração indisponível." });
  const service = createClient(project, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: identity, error: authError } = await service.auth.getUser(token);
  if (authError || !identity.user) return res.status(401).json({ error: "Sessão inválida." });
  const userId = identity.user.id;
  // The client requests this only for an exam journey. Its first save can still
  // be pending, so checking study_states here would make activation race that save.
  const { data: row, error: readError } = await service.from("journey_modules").select("essays,settings").eq("user_id", userId).eq("journey_id", journeyId).maybeSingle();
  if (readError) return res.status(503).json({ error: "Módulo indisponível (leitura)." });
  if (row?.essays || row?.settings?.essaysManuallyDisabled) return res.json({ essays: !!row?.essays });
  const { error: writeError } = await service.from("journey_modules").upsert({ user_id: userId, journey_id: journeyId, essays: true, settings: row?.settings ?? {} }, { onConflict: "user_id,journey_id" });
  if (writeError) return res.status(503).json({ error: "Não foi possível ativar Redações (escrita)." });
  return res.json({ essays: true });
}
