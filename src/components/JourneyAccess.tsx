import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
export type MethodSettings = {
  durations?: number[];
  threshold?: number;
  reviewIntervals?: number[];
  expectedCycles?: number;
  calendarDaysRequired?: boolean;
  portraits?: string[];
};
export function useJourneyAccess(journeyId: string) {
  const [access, set] = useState({
      owner: false,
      essays: false,
      settings: {} as MethodSettings,
    }),
    [message, setMessage] = useState("");
  const [checking, setChecking] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    let current = true;
    setChecking(true);
    setLoadError("");
    set({ owner: false, essays: false, settings: {} as MethodSettings });
    (async () => {
      const client = supabase;
      if (!client) throw new Error("Supabase indisponível");
      const session = (await client.auth.getSession()).data.session;
      if (!session) throw new Error("Sessão indisponível");
      const [owner, modules] = await Promise.all([
        client
          .from("everwesty_owner")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle(),
        client
          .from("journey_modules")
          .select("essays,settings")
          .eq("user_id", session.user.id)
          .eq("journey_id", journeyId)
          .maybeSingle(),
      ]);
      if (current)
        set({
          owner: !!owner.data,
          essays: !!modules.data?.essays,
          settings: (modules.data?.settings ?? {}) as MethodSettings,
        });
      if (modules.error) throw new Error("Permissões indisponíveis");
    })()
      .catch(() => {
        if (current) setLoadError("Não foi possível consultar as permissões de Redações.");
      })
      .finally(() => {
        if (current) setChecking(false);
      });
    return () => {
      current = false;
    };
  }, [journeyId, version]);
  async function saveSettings(
    settings: MethodSettings,
    essays = access.essays,
  ) {
    const client = supabase;
    if (!client) return;
    const session = (await client.auth.getSession()).data.session;
    if (!session) return;
    const { error } = await client.from("journey_modules").upsert(
      {
        user_id: session.user.id,
        journey_id: journeyId,
        essays,
        settings,
      },
      { onConflict: "user_id,journey_id" },
    );
    setMessage(error ? "Falha ao salvar permissão." : "Permissão atualizada.");
    if (!error) setVersion((n) => n + 1);
  }
  return {
    ...access,
    checking,
    loadError,
    message,
    saveSettings,
    toggle: () => saveSettings(access.settings, !access.essays),
  };
}
