import { FormEvent, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<unknown>(null);
  const [checking, setChecking] = useState(true);
  const client = supabase;
  useEffect(() => {
    if (!client) return;
    void client.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setChecking(false);
    });
    const listener = client.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.data.subscription.unsubscribe();
  }, []);
  if (!client) return children;
  if (checking) {
    return <div className="page-loading">Conectando ao Everest…</div>;
  }
  if (session) return children;
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    const result = await client.auth.signInWithPassword({ email, password });
    if (result.error) setError("E-mail ou senha inválidos.");
    else setSession(result.data.session);
    setLoading(false);
  };
  return (
    <main className="page-loading auth-screen">
      <form className="panel auth-card" onSubmit={submit}>
        <p className="eyebrow">EVEREST MED</p>
        <h1>Bem-vindo de volta, Kevin.</h1>
        <p>Entre para continuar seus estudos.</p>
        <label>E-mail<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
        <label>Senha<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
        {error && <p role="alert">{error}</p>}
        <button className="button-primary" disabled={loading}>{loading ? "Entrando…" : "Entrar"}</button>
      </form>
    </main>
  );
}
