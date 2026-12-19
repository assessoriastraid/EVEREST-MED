import { useState } from "react";
import { supabase } from "../lib/supabase";

type Account = { id: string; email?: string };
type Journey = { id: string; name: string; essays: boolean };

export function EssayModuleSettings({ journeyId, objective, enabled, refresh }: {
  journeyId: string; objective: string; enabled: boolean; refresh: () => void;
}) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [account, setAccount] = useState("");
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [page, setPage] = useState(1);
  const [next, setNext] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function run(task: (token: string, userId: string) => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) throw new Error("Entre novamente para continuar.");
      await task(session.access_token, session.user.id);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Falha ao consultar a disponibilidade.");
    } finally { setBusy(false); }
  }

  async function request(path: string, token: string, body?: { id: string; journey: string; essays: boolean }) {
    const response = await fetch("/api/admin-users" + path, {
      method: body ? "PATCH" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Falha ao consultar as jornadas.");
    return result;
  }

  function list(number: number) {
    void run(async (token) => {
      const result = await request("?page=" + number, token);
      setAccounts(result.users);
      setAccount("");
      setJourneys([]);
      setPage(number);
      setNext(!!result.next);
    });
  }

  return <details className="v1-panel" style={{ marginTop: 16 }}>
    <summary>Disponibilidade de Redações</summary>
    <p>{objective} · {enabled ? "Redações ativas" : "Redações desativadas"}</p>
    <button type="button" className="button-secondary" disabled={busy} onClick={() => void run(async (_, userId) => {
      const { data: row } = await supabase.from("journey_modules").select("settings").eq("user_id", userId).eq("journey_id", journeyId).maybeSingle();
      const { error } = await supabase.from("journey_modules").upsert({ user_id: userId, journey_id: journeyId, essays: !enabled, settings: { ...(row?.settings ?? {}), essaysManuallyDisabled: enabled } }, {
        onConflict: "user_id,journey_id",
      });
      if (error) throw new Error("Falha ao alterar a disponibilidade.");
      refresh();
      setMessage(enabled ? "Redações desativadas." : "Redações ativadas.");
    })}>{enabled ? "Desativar nesta jornada" : "Ativar nesta jornada"}</button>
    <details>
      <summary>Módulo em outras contas</summary>
      <button type="button" className="button-secondary" disabled={busy} onClick={() => list(1)}>Consultar jornadas</button>
      {accounts.length > 0 && <label>Conta
        <select value={account} disabled={busy} onChange={(event) => {
          const id = event.target.value;
          setAccount(id); setJourneys([]);
          if (id) void run(async (token) => {
            const result = await request("?account=" + encodeURIComponent(id), token);
            setJourneys(result.journeys);
          });
        }}>
          <option value="">Selecione</option>{accounts.map((entry) => <option key={entry.id} value={entry.id}>{entry.email ?? entry.id}</option>)}
        </select>
      </label>}
      {page > 1 && <button type="button" className="button-secondary" disabled={busy} onClick={() => list(page - 1)}>Anterior</button>}
      {next && <button type="button" className="button-secondary" disabled={busy} onClick={() => list(page + 1)}>Próxima</button>}
      {journeys.map((entry) => <p key={entry.id}>{entry.name} · <button type="button" className="button-secondary" disabled={busy}
        onClick={() => void run(async (token) => {
          await request("", token, { id: account, journey: entry.id, essays: !entry.essays });
          setJourneys((items) => items.map((item) => item.id === entry.id ? { ...item, essays: !item.essays } : item));
          refresh();
          setMessage("Disponibilidade atualizada.");
        })}>{entry.essays ? "Desativar Redações" : "Ativar Redações"}</button></p>)}
    </details>
    <p role="status">{message}</p>
  </details>;
}
