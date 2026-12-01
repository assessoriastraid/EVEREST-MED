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
  const [access, set] = useState({ essays: false, settings: {} as MethodSettings });
  const [checking, setChecking] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let current = true;
    setChecking(true);
    setLoadError("");
    set({ essays: false, settings: {} as MethodSettings });
    (async () => {
      const client = supabase;
      if (!client) throw new Error("Supabase indisponível");
      const session = (await client.auth.getSession()).data.session;
      if (!session) throw new Error("Sessão indisponível");
      const modules = await client
        .from("journey_modules")
        .select("essays,settings")
        .eq("user_id", session.user.id)
        .eq("journey_id", journeyId)
        .maybeSingle();
      if (modules.error) throw new Error("Permissões indisponíveis");
      if (current)
        set({
          essays: !!modules.data?.essays,
          settings: (modules.data?.settings ?? {}) as MethodSettings,
        });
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
  }, [journeyId]);
  return { ...access, checking, loadError };
}
