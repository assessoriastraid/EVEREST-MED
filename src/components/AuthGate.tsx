import { Brand } from "./Brand";
import { Fragment, useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Eye, EyeOff, Mountain } from "lucide-react";
import { supabase } from "../lib/supabase";

function OpeningSequence({ onComplete }: { onComplete: () => void }) {
  useEffect(() => {
    const timer = window.setTimeout(onComplete, 6800);
    return () => window.clearTimeout(timer);
  }, [onComplete]);

  return (
    <main className="opening-sequence" aria-label="Abrindo o EVERWESTY">
      <div className="opening-scene" aria-hidden="true" />
      <div className="opening-moon" aria-hidden="true" />
      <div className="opening-wind opening-hair" aria-hidden="true" />
      <div className="opening-wind opening-scarf" aria-hidden="true" />
      <div className="opening-mist opening-mist-one" aria-hidden="true" />
      <div className="opening-mist opening-mist-two" aria-hidden="true" />
      <div className="opening-mist opening-mist-three" aria-hidden="true" />
      <div className="opening-content">
        <Brand />
        <p>Uma subida por vez.</p>
        <div className="opening-loader" aria-hidden="true">
          <span />
        </div>
        <small>PREPARANDO SUA ASCENSÃO</small>
      </div>
    </main>
  );
}

export function AuthGate({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [opening, setOpening] = useState(true);
  const client = supabase;
  const [newPassword, setNewPassword] = useState(() =>
    ["invite", "recovery"].includes(
      new URLSearchParams(location.hash.slice(1)).get("type") ?? "",
    ),
  );
  const [recovery, setRecovery] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((_event, next) => {
      if (_event === "PASSWORD_RECOVERY") setNewPassword(true);
      setSession(next);
      setChecking(false);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    const load = async () => {
      const next = (await client?.auth.getSession())?.data.session ?? null;
      setSession(next);
      setChecking(false);
    };
    void load();
  }, [client]);

  if (!client) return <p role="alert">Autenticação indisponível.</p>;
  if (opening)
    return <OpeningSequence onComplete={() => setOpening(false)} />;
  if (checking)
    return (
      <main className="v1-splash" role="status">
        <Brand />
        <progress aria-label="Verificando sessão" />
      </main>
    );
  if (session && newPassword)
    return (
      <main className="auth-screen">
        <form
          className="v1-panel"
          onSubmit={async (e) => {
            e.preventDefault();
            setLoading(true);
            try {
              const result = await client.auth.updateUser({ password });
              if (result.error) {
                setError("Confira a senha e a validade do link.");
                return;
              }
              setPassword("");
              setNewPassword(false);
            } catch {
              setError("Falha de conexão.");
            } finally {
              setLoading(false);
            }
          }}
        >
          <Brand />
          <label>
            Defina sua senha
            <input
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <button disabled={loading}>Salvar senha</button>
          <p role="alert">{error}</p>
        </form>
      </main>
    );
  if (session)
    return (
      <Fragment key={session.user.id}>
        {children}
      </Fragment>
    );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      if (recovery) {
        const result = await client.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: location.origin,
        });
        if (result.error) setError("Não foi possível enviar o link agora.");
        else
          setMessage(
            "Se o e-mail estiver autorizado, você receberá o link de recuperação.",
          );
        return;
      }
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
            <Brand />
          </div>
          <div className="auth-content">
            <h1 id="auth-title">
              A subida
              <br />
              <em>continua.</em>
            </h1>
            <p>Entre para acessar suas jornadas.</p>
            {checking ? (
              <p className="auth-checking" role="status">
                Verificando sua sessão…
              </p>
            ) : (
              <form className="auth-form" onSubmit={submit}>
                <label htmlFor="auth-email">E-mail</label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  inputMode="email"
                  placeholder="Seu e-mail"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
                {!recovery && (
                  <>
                    <label htmlFor="auth-password">Senha</label>
                    <div className="auth-password">
                      <input
                        id="auth-password"
                        type={visible ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder="Sua senha"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setVisible(!visible)}
                        aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
                        aria-controls="auth-password"
                      >
                        {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                      </button>
                    </div>
                  </>
                )}
                {error && (
                  <p className="auth-error" role="alert">
                    {error}
                  </p>
                )}
                <button
                  className="auth-submit"
                  disabled={loading}
                  type="submit"
                >
                  {loading ? "Aguarde…" : recovery ? "Enviar link" : "Entrar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecovery(!recovery);
                    setMessage("");
                    setError("");
                  }}
                >
                  {recovery ? "Voltar ao login" : "Esqueceu a senha?"}
                </button>
                <p role="status">{message}</p>
              </form>
            )}
          </div>
        </div>
        <div className="auth-art" aria-hidden="true" />
      </section>
    </main>
  );
}
