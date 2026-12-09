import { ArrowRight, CalendarDays } from "lucide-react";
import { dateKey, displayDate } from "../utils/dates";
import { ordinal, type Plan } from "../utils/journey";
import { Brand } from "./Brand";
import { AnimatedValue } from "./ui/AnimatedValue";
import "./journey-welcome.css";

export function JourneyWelcome({ name, plan, onContinue }: {
  name?: string;
  plan?: Plan;
  onContinue: () => void;
}) {
  const daysLeft = plan?.end ? Math.max(0, ordinal(plan.end) - ordinal(dateKey())) : null;
  const firstName = name?.trim().split(/\s+/)[0];
  const destination = plan?.mode === "prova" ? "para a prova" : "para o final da sua jornada";

  return <main className="journey-welcome" aria-labelledby="journey-welcome-title">
    <div className="journey-welcome-art" aria-hidden="true" />
    <div className="journey-welcome-top"><Brand /><span>SEU PRÓXIMO PASSO</span></div>
    <section className="journey-welcome-card">
      <span className="journey-welcome-kicker"><CalendarDays size={16} aria-hidden="true" /> CONTAGEM REGRESSIVA</span>
      <h1 id="journey-welcome-title">{firstName ? `${firstName},` : "Olá,"}<br /><span>{daysLeft === null ? "vamos começar." : daysLeft === 0 ? "o dia chegou." : "faltam"}</span></h1>
      {daysLeft !== null && <p className="journey-welcome-count"><strong><AnimatedValue value={daysLeft.toLocaleString("pt-BR")} /></strong><span>{daysLeft === 1 ? "dia" : "dias"}</span></p>}
      {daysLeft !== null && <p className="journey-welcome-destination">{destination}{plan?.end && <small> · {displayDate(plan.end)}</small>}</p>}
      <p className="journey-welcome-message">Permaneça firme. Cada dia conta na sua ascensão.</p>
      <button type="button" className="journey-welcome-continue" onClick={onContinue}>Continuar <ArrowRight size={19} aria-hidden="true" /></button>
    </section>
    <span className="journey-welcome-bottom">EVERWESTY · UM PASSO MAIS ALTO</span>
  </main>;
}
