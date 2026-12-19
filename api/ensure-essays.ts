import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";

const project = "https://abmsupxfkeicsvzyuxkd.supabase.co";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Método inválido." });
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  const journeyId = req.body?.journeyId;
  const testSourceId = req.body?.testSourceId;
  if (!token || typeof journeyId !== "string" || !journeyId || journeyId.length > 120)
    return res.status(400).json({ error: "Jornada inválida." });
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) return res.status(503).json({ error: "Configuração indisponível." });
  const service = createClient(project, secret, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: identity, error: authError } = await service.auth.getUser(token);
  if (authError || !identity.user) return res.status(401).json({ error: "Sessão inválida." });
  const userId = identity.user.id;
  const { data: state, error: stateError } = await service.from("study_states").select("data").eq("user_id", userId).maybeSingle();
  if (stateError) return res.status(503).json({ error: "Jornada indisponível." });
  const journey = state?.data?.everests?.find((entry: { id: string }) => entry.id === journeyId);
  const source = typeof testSourceId === "string" && testSourceId !== journeyId
    ? state?.data?.everests?.find((entry: { id: string }) => entry.id === testSourceId)
    : undefined;
  if (!journey && !(journeyId === "medicina" && state?.data?.topics) && !source) return res.status(404).json({ error: "Jornada não encontrada." });
  if (!journey && source && (source.data?.learningGoal?.mode ?? source.data?.plan?.mode) === "habilidade")
    return res.json({ essays: false });
  const config = journey?.data?.learningGoal;
  if (config && (config.mode !== "prova" || config.modules?.essays?.manuallyDisabled && !journey.data?.testSourceId))
    return res.json({ essays: false });
  const { data: row, error: readError } = await service.from("journey_modules").select("essays,settings").eq("user_id", userId).eq("journey_id", journeyId).maybeSingle();
  if (readError) return res.status(503).json({ error: "Módulo indisponível." });
  if (row?.essays || row?.settings?.essaysManuallyDisabled) return res.json({ essays: !!row?.essays });
  const { error: writeError } = await service.from("journey_modules").upsert({ user_id: userId, journey_id: journeyId, essays: true, settings: row?.settings ?? {} }, { onConflict: "user_id,journey_id" });
  if (writeError) return res.status(503).json({ error: "Não foi possível ativar Redações." });
  return res.json({ essays: true });
}
