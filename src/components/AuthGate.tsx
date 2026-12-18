import { Brand } from "./Brand";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../lib/supabase";

const openingMedia = {
  phone: {
    video: "/videos/everwesty-samurai-intro.mp4",
    poster: "/images/everwesty-samurai-intro-poster.webp",
  },
  tablet: {
    video: "/videos/everwesty-samurai-intro-tablet.mp4",
    poster: "/images/everwesty-samurai-intro-tablet-poster.webp",
  },
  notebook: {
    video: "/videos/everwesty-samurai-intro-notebook.mp4",
    poster: "/images/everwesty-samurai-intro-notebook-poster.webp",
  },
} as const;

function openingFormat(): keyof typeof openingMedia {
  if (window.matchMedia("(min-width: 600px) and (min-aspect-ratio: 1/1)").matches) return "notebook";
  if (window.matchMedia("(min-width: 600px)").matches) return "tablet";
  return "phone";
}

function OpeningSequence({ finishing }: { finishing: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const startedAt = useRef(performance.now());
  const [format, setFormat] = useState(openingFormat);

  useEffect(() => {
    const updateFormat = () => setFormat(openingFormat());
    window.addEventListener("resize", updateFormat);
    return () => window.removeEventListener("resize", updateFormat);
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => {
      void videoRef.current?.play().catch(() => undefined);
    }, Math.max(0, 3000 - (performance.now() - startedAt.current)));
    return () => window.clearTimeout(timer);
  }, [format]);

  useEffect(() => {
    if (finishing) videoRef.current?.pause();
  }, [finishing]);

  return (
    <main className="opening-sequence" data-opening-format={format} data-finishing={finishing} aria-label="Abrindo o EVERWESTY">
      <div className="opening-scene" aria-hidden="true">
        <div className="opening-art">
          <video
            key={format}
            ref={videoRef}
            className="opening-video"
            src={openingMedia[format].video}
            muted
            playsInline
            preload="auto"
            poster={openingMedia[format].poster}
          />
        </div>
      </div>
      <div className="opening-film" aria-hidden="true" />
      <div className="opening-content">
        <Brand />
        <div
          className="opening-loader"
          data-finishing={finishing}
          role="progressbar"
          aria-label="Carregando o EVERWESTY"
        >
          <span />
        </div>
      </div>
    </main>
  );
}

export function AuthGate({
  children,
}: {
  children: (userId: string, onReady: (userId: string) => void) => ReactNode;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [opening, setOpening] = useState(true);
  const [openingElapsed, setOpeningElapsed] = useState(false);
  const [readyUserId, setReadyUserId] = useState<string | null>(null);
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
      if (!next) setReadyUserId(null);
      setChecking(false);
    });
    return () => data.subscription.unsubscribe();
  }, [client]);

  useEffect(() => {
    const timer = window.setTimeout(() => setOpeningElapsed(true), 6100);
    return () => window.clearTimeout(timer);
  }, []);

  const accountReady = session !== null && readyUserId === session.user.id;
  const canFinishOpening =
    openingElapsed && !checking && (!session || newPassword || accountReady);

  useEffect(() => {
    if (!opening || !canFinishOpening) return;
    const timer = window.setTimeout(() => setOpening(false), 420);
    return () => window.clearTimeout(timer);
  }, [opening, canFinishOpening]);

  if (!client) return <p role="alert">Autenticação indisponível.</p>;
  const passwordScreen =
    session && newPassword ? (
      <main className="auth-screen auth-gate-enter">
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
    ) : null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading || session) return;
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

  const loginScreen = (
    <main className="auth-screen auth-gate-enter">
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
                  disabled={loading || !!session}
                  type="submit"
                >
                  {loading || session ? "Aguarde…" : recovery ? "Enviar link" : "Entrar"}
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

  return (
    <>
      {opening && <OpeningSequence finishing={canFinishOpening} />}
      {session && !newPassword && (
        <div key={session.user.id} hidden={opening || !accountReady} className={!opening && accountReady ? "auth-gate-enter" : undefined}>
          {children(session.user.id, setReadyUserId)}
        </div>
      )}
      {!opening && (passwordScreen ?? (!accountReady && loginScreen))}
    </>
  );
}
