import { Fragment, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { ArrowRight, Eye, EyeOff, Mountain } from "lucide-react";
import { supabase } from "../lib/supabase";

export function AuthGate({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const client = supabase;

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      setChecking(false);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  if (!client) return children;
  if (session) return <Fragment key={session.user.id}>{children}</Fragment>;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const { data, error: failure } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (data.session) {
        setPassword("");
        setVisible(false);
        setSession(data.session);
      } else if (failure?.code === "invalid_credentials") {
        setError("Confira o e-mail e a senha e tente de novo.");
      } else if (failure?.code === "email_not_confirmed") {
        setError("Confirme seu e-mail antes de entrar.");
      } else {
        setError("Não deu para entrar agora. Tente novamente em instantes.");
      }
    } catch {
      setError("Não deu para conectar. Confira sua internet e tente de novo.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="auth-screen">
      <section className="auth-layout" aria-labelledby="auth-title">
        <div className="auth-workspace">
          <div className="auth-brand">
            <span className="brand-symbol"><Mountain size={23} aria-hidden="true" /></span>
            <span>Everesty</span>
          </div>
          <div className="auth-content">
            <h1 id="auth-title">A subida<br /><em>continua.</em></h1>
            <p>Entre para escolher seu Everest e continuar seus estudos.</p>
            {checking ? (
              <p className="auth-checking" role="status">Verificando sua sessão…</p>
            ) : (
              <form className="auth-form" onSubmit={submit}>
                <label htmlFor="auth-email">E-mail</label>
                <input id="auth-email" type="email" autoComplete="username"
                  autoCapitalize="none" spellCheck={false} inputMode="email"
                  placeholder="Seu e-mail" required value={email}
                  onChange={(event) => setEmail(event.target.value)} />
                <label htmlFor="auth-password">Senha</label>
                <div className="auth-password">
                  <input id="auth-password" type={visible ? "text" : "password"}
                    autoComplete="current-password" placeholder="Sua senha"
                    required value={password}
                    onChange={(event) => setPassword(event.target.value)} />
                  <button type="button" onClick={() => setVisible(!visible)}
                    aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                    aria-controls="auth-password">
                    {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
                {error && <p className="auth-error" role="alert">{error}</p>}
                <button className="auth-submit" disabled={loading} type="submit">
                  {loading ? "Entrando…" : "Entrar"}<ArrowRight size={19} aria-hidden="true" />
                </button>
              </form>
            )}
          </div>
        </div>
        <div className="auth-art" aria-hidden="true" />
      </section>
    </main>
  );
}
