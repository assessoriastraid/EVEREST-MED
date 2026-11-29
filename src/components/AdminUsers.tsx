import { useState } from "react";
import { supabase } from "../lib/supabase";
type Person = { id: string; email: string; disabled: boolean };
export function AdminUsers() {
  const [users, setUsers] = useState<Person[]>([]),
    [email, setEmail] = useState(""),
    [status, setStatus] = useState(""),
    [page, setPage] = useState(1),
    [next, setNext] = useState(false),
    [busy, setBusy] = useState(false);
  const [account, choose] = useState(""),
    [journeys, setJourneys] = useState<
      { id: string; name: string; essays: boolean }[]
    >([]);
  async function inspect(
    id: string,
    patch?: { journey: string; essays: boolean },
  ) {
    setBusy(true);
    try {
      const token = (await supabase.auth.getSession()).data.session
        ?.access_token;
      const headers = {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      };
      if (patch) {
        const response = await fetch("/api/admin-users", {
          method: "PATCH",
          headers,
          body: JSON.stringify({ id, ...patch }),
        });
        if (!response.ok) throw Error("Falha ao alterar módulo.");
      }
      const response = await fetch(
        "/api/admin-users?account=" + encodeURIComponent(id),
        { headers },
      );
      const result = await response.json();
      if (!response.ok) throw Error(result.error);
      choose(id);
      setJourneys(result.journeys);
      setStatus(
        result.journeys.length
          ? "Jornadas carregadas."
          : "Esta conta ainda não possui jornadas.",
      );
    } catch (e) {
      setStatus(
        e instanceof Error ? e.message : "Falha ao consultar jornadas.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function send(method: string, body?: unknown, p = page) {
    if (busy) return;
    setBusy(true);
    try {
      const token = (await supabase?.auth.getSession())?.data.session
        ?.access_token;
      const call = async (m: string, b?: unknown) => {
        const r = await fetch("/api/admin-users?page=" + p, {
          method: m,
          headers: {
            Authorization: "Bearer " + token,
            "Content-Type": "application/json",
          },
          body: b ? JSON.stringify(b) : undefined,
        });
        const data = await r.json();
        if (!r.ok) throw Error(data.error);
        return data;
      };
      if (method !== "GET") await call(method, body);
      const result = await call("GET");
      setUsers(result.users);
      setPage(p);
      setNext(!!result.next);
      setStatus(
        method === "GET" ? "Contas carregadas." : "Alteração registrada.",
      );
    } catch (e) {
      setStatus(e instanceof Error ? e.message : "Falha ao gerenciar contas.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <section>
      <h2>Contas autorizadas</h2>
      <button disabled={busy} onClick={() => send("GET")}>
        Consultar contas
      </button>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void send("POST", { email });
        }}
      >
        <label>
          E-mail para convite
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <button disabled={busy}>Enviar convite</button>
      </form>
      {users.map((u) => (
        <div key={u.id}>
          {u.email}{" "}
          <button disabled={busy} onClick={() => inspect(u.id)}>
            Jornadas
          </button>
          {account === u.id &&
            journeys.map((j) => (
              <div key={j.id}>
                {j.name}{" "}
                <button
                  disabled={busy}
                  onClick={() =>
                    inspect(u.id, { journey: j.id, essays: !j.essays })
                  }
                >
                  {j.essays ? "Desativar" : "Ativar"} redações
                </button>
              </div>
            ))}
          <button
            disabled={busy}
            onClick={() => {
              const email = prompt("Novo e-mail desta conta", u.email);
              if (email && email !== u.email)
                void send("PATCH", { id: u.id, email });
            }}
          >
            Editar e-mail
          </button>
          <button
            disabled={busy}
            onClick={() => {
              if (confirm("Alterar o acesso desta conta?"))
                void send("PATCH", { id: u.id, disabled: !u.disabled });
            }}
          >
            {u.disabled ? "Reativar" : "Desativar"}
          </button>
        </div>
      ))}
      {page > 1 && (
        <button onClick={() => send("GET", undefined, page - 1)}>
          Anterior
        </button>
      )}
      {next && (
        <button onClick={() => send("GET", undefined, page + 1)}>
          Próxima
        </button>
      )}
      <p role="status">{status}</p>
    </section>
  );
}
