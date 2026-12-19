import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
export type MethodSettings = {
  essaysManuallyDisabled?: boolean;
  durations?: number[];
  threshold?: number;
  reviewIntervals?: number[];
  expectedCycles?: number;
  calendarDaysRequired?: boolean;
  portraits?: string[];
};
export function useJourneyAccess(journeyId: string, defaultEssays = false) {
  const [access, set] = useState({ owner: false, essays: false, settings: {} as MethodSettings });
  const [version, setVersion] = useState(0);
  const [checking, setChecking] = useState(true);
  const [loadError, setLoadError] = useState("");
  useEffect(() => {
    let current = true;
    setChecking(true);
    setLoadError("");
    (async () => {
      const client = supabase;
      if (!client) throw new Error("Supabase indisponível");
      const session = (await client.auth.getSession()).data.session;
      if (!session) throw new Error("Sessão indisponível");
      const [modules, owner] = await Promise.all([
        client.from("journey_modules").select("essays,settings").eq("user_id", session.user.id).eq("journey_id", journeyId).maybeSingle(),
        client.from("everwesty_owner").select("user_id").eq("user_id", session.user.id).maybeSingle(),
      ]);
      if (modules.error) throw new Error("Permissões indisponíveis");
      let essays = !!modules.data?.essays;
      const settings = (modules.data?.settings ?? {}) as MethodSettings;
      if (current) set({ owner: !!owner.data, essays, settings });
      if (defaultEssays && !essays && !modules.data?.settings?.essaysManuallyDisabled) {
        const response = await fetch("/api/ensure-essays", {
          method: "POST",
          headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ journeyId }),
        });
        if (response.ok) essays = !!(await response.json()).essays;
        else {
          // If this account can manage its own module row, repair it directly.
          const { error } = await client.from("journey_modules").upsert({
            user_id: session.user.id, journey_id: journeyId, essays: true, settings,
          }, { onConflict: "user_id,journey_id" });
          if (!error) essays = true;
          if (!essays) {
            const details = await response.json().catch(() => null);
            throw new Error(typeof details?.error === "string" ? details.error : "Não foi possível ativar Redações.");
          }
        }
      }
      if (current)
        set({
          owner: !!owner.data,
          essays,
          settings,
        });
    })()
      .catch((error) => {
        if (current) setLoadError(error instanceof Error ? error.message : "Não foi possível consultar as permissões de Redações.");
      })
      .finally(() => {
        if (current) setChecking(false);
      });
    return () => {
      current = false;
    };
  }, [journeyId, version, defaultEssays]);
  return { ...access, checking, loadError, refresh: () => setVersion((value) => value + 1) };
}
