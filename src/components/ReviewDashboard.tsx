import type { StudyData } from "../hooks/useStudyData";
import { displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";

type Props = {
  today: string;
  history: NonNullable<StudyData["reviewLog"]>;
  queue: { due: string }[];
};

export function ReviewDashboard({ today, history, queue }: Props) {
  const end = ordinal(today);
  const days = Array.from({ length: 7 }, (_, index) => ({
    date: fromOrdinal(end - 6 + index),
    count: 0,
  }));
  for (const entry of history) {
    const day = days[ordinal(entry.date) - end + 6];
    if (day) day.count++;
  }
  const peak = Math.max(1, ...days.map((day) => day.count));
  const total = days.reduce((sum, day) => sum + day.count, 0);
  const overdue = queue.filter((entry) => entry.due < today).length;
  const dueToday = queue.filter((entry) => entry.due === today).length;
  const deadlines = [
    { label: "Atrasadas", count: overdue, color: "#ed1c2e" },
    { label: "Para hoje", count: dueToday, color: "#f0d5d9" },
    { label: "Futuras", count: queue.length - overdue - dueToday, color: "#777b85" },
  ];

  return (
    <section className="surface-panel reviews-section" aria-label="Painel de revisões">
      <ChartReveal className="reviews-charts" mountOnEnter={false}>{() => <>
        <figure>
          <figcaption><span className="section-eyebrow">RITMO DE REVISÃO</span><h2>Últimos 7 dias</h2><p><strong><AnimatedValue value={total} /></strong> {total === 1 ? "revisão concluída" : "revisões concluídas"}</p></figcaption>
          <ol className="reviews-bars">
            {days.map(({ date, count }) => (
              <li key={date} data-today={date === today} aria-label={`${displayDate(date)}: ${count} revisões`}>
                <div className="review-column">
                  <b><AnimatedValue value={count} /></b>
                  <i style={{ height: `${count ? Math.max(9, count / peak * 100) : 0}%` }} />
                </div>
                <time dateTime={date}>{date === today ? "Hoje" : displayDate(date, { day: "2-digit", month: "2-digit" })}</time>
              </li>
            ))}
          </ol>
        </figure>
        <figure>
          <figcaption><span className="section-eyebrow">PRIORIDADE DA FILA</span><h2>Prazos das revisões</h2><p><strong><AnimatedValue value={queue.length} /></strong> {queue.length === 1 ? "revisão pendente" : "revisões pendentes"}</p></figcaption>
          <dl className="reviews-legend reviews-deadlines">
            {deadlines.map(({ label, count, color }) => (
              <div key={label}>
                <dt><i style={{ background: color }} />{label}</dt><dd><AnimatedValue value={count} /></dd>
                <span className="reviews-deadline-track"><i style={{ width: `${queue.length ? count / queue.length * 100 : 0}%`, background: label === "Atrasadas" ? "linear-gradient(90deg, #10070a, #920c23 55%, #d71631)" : color }} /></span>
              </div>
            ))}
          </dl>
          <p className="reviews-queue-note">{overdue ? `${overdue} para recuperar primeiro` : dueToday ? "Todas as revisões em dia; veja as de hoje" : "Nenhuma revisão vencida"}</p>
        </figure>
      </>}</ChartReveal>
    </section>
  );
}
