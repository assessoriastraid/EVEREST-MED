import type { VercelRequest, VercelResponse } from "@vercel/node";
import { createClient } from "@supabase/supabase-js";
const project = "https://abmsupxfkeicsvzyuxkd.supabase.co";
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: "Entre para continuar." });
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret)
    return res.status(503).json({
      error: "Administração de contas ainda não configurada no servidor.",
    });
  const service = createClient(project, secret, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: identity, error } = await service.auth.getUser(token);
  if (error || !identity.user)
    return res.status(401).json({ error: "Sessão inválida." });
  const { data: owner } = await service
    .from("everwesty_owner")
    .select("user_id")
    .eq("user_id", identity.user.id)
    .maybeSingle();
  if (!owner)
    return res.status(403).json({ error: "Acesso restrito ao proprietário." });
  const api = service.auth.admin;
  if (req.method === "GET" && typeof req.query.account === "string") {
    const account = req.query.account;
    const { data: row, error } = await service
      .from("study_states")
      .select("data")
      .eq("user_id", account)
      .maybeSingle();
    if (error)
      return res
        .status(400)
        .json({ error: "Não foi possível consultar as jornadas." });
    const { data: modules, error: failure } = await service
      .from("journey_modules")
      .select("journey_id,essays,settings")
      .eq("user_id", account);
    if (failure)
      return res
        .status(503)
        .json({ error: "Configuração de módulos indisponível." });
    const journeys = Array.isArray(row?.data?.everests)
      ? row.data.everests
      : row?.data?.topics
        ? [{ id: "medicina", objective: "Medicina" }]
        : [];
    return res.json({
      journeys: journeys.map((j: { id: string; objective: string; data?: { learningGoal?: { mode?: string } } }) => ({
        id: j.id,
        name: j.objective,
        essays: (() => {
          const module = modules?.find((m) => m.journey_id === j.id);
          return !!module?.essays || (j.data?.learningGoal?.mode === "prova" && !module?.settings?.essaysManuallyDisabled);
        })(),
      })),
    });
  }
  if (req.method === "PATCH" && typeof req.body?.journey === "string") {
    const { id, journey, essays } = req.body;
    if (typeof id !== "string" || typeof essays !== "boolean")
      return res.status(400).json({ error: "Permissão inválida." });
    const { data: row } = await service
      .from("study_states")
      .select("data")
      .eq("user_id", id)
      .maybeSingle();
    if (
      !row?.data?.everests?.some((j: { id: string }) => j.id === journey) &&
      !(journey === "medicina" && row?.data?.topics)
    )
      return res.status(404).json({ error: "Jornada não encontrada." });
    const restricted = createClient(project, secret, {
      global: { headers: { Authorization: "Bearer " + token } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: moduleRow } = await service.from("journey_modules").select("settings").eq("user_id", id).eq("journey_id", journey).maybeSingle();
    const { error } = await restricted
      .from("journey_modules")
      .upsert(
        { user_id: id, journey_id: journey, essays, settings: { ...(moduleRow?.settings ?? {}), essaysManuallyDisabled: !essays } },
        { onConflict: "user_id,journey_id" },
      );
    return res
      .status(error ? 400 : 200)
      .json(error ? { error: "Falha ao atualizar módulo." } : { ok: true });
  }
  if (req.method === "GET") {
    const page = Number(req.query.page ?? 1);
    if (!Number.isInteger(page) || page < 1)
      return res.status(400).json({ error: "Página inválida." });
    const { data, error } = await api.listUsers({ page, perPage: 50 });
    if (error)
      return res.status(502).json({ error: "Falha ao listar contas." });
    return res.json({
      users: data.users.map((u) => ({
        id: u.id,
        email: u.email,
        disabled: Date.parse(u.banned_until ?? "") > Date.now(),
      })),
      next: data.nextPage,
    });
  }
  if (req.method === "POST") {
    const email = req.body?.email;
    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return res.status(400).json({ error: "E-mail inválido." });
    const { error } = await api.inviteUserByEmail(email);
    return res
      .status(error ? 400 : 200)
      .json(error ? { error: "Falha ao enviar convite." } : { ok: true });
  }
  if (req.method === "PATCH") {
    const { id, disabled, email } = req.body ?? {};
    if (
      typeof id !== "string" ||
      id === owner.user_id ||
      !(
        typeof disabled === "boolean" ||
        (typeof email === "string" && email.trim())
      )
    )
      return res.status(400).json({ error: "Alteração inválida." });
    const { error } = await api.updateUserById(
      id,
      typeof disabled === "boolean"
        ? { ban_duration: disabled ? "876000h" : "none" }
        : { email },
    );
    return res
      .status(error ? 400 : 200)
      .json(error ? { error: "Falha ao atualizar a conta." } : { ok: true });
  }
  return res.status(405).json({ error: "Operação indisponível." });
}
