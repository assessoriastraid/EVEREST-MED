import type { StudyData } from "../hooks/useStudyData";
import { displayDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";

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
    { label: "Atrasadas", count: overdue, color: "#ff5068" },
    { label: "Para hoje", count: dueToday, color: "#efb956" },
    { label: "Futuras", count: queue.length - overdue - dueToday, color: "#91adce" },
  ];

  return (
    <section className="surface-panel reviews-section" aria-label="Painel de revisões">
      <div className="reviews-charts">
        <figure>
          <figcaption>
            <h2>Revisões por dia</h2>
            <p>Últimos 7 dias · {total} {total === 1 ? "revisão" : "revisões"}</p>
          </figcaption>
          <ol className="reviews-bars">
            {days.map(({ date, count }) => (
              <li key={date} aria-label={`${displayDate(date)}: ${count} revisões`}>
                <div className="review-column">
                  <b>{count}</b>
                  <i style={{ height: `${count / peak * 78}%` }} />
                </div>
                <time dateTime={date}>{date === today ? "Hoje" : displayDate(date, { day: "2-digit", month: "2-digit" })}</time>
              </li>
            ))}
          </ol>
        </figure>
        <figure>
          <figcaption>
            <h2>Prazos das revisões</h2>
            <p>{queue.length} {queue.length === 1 ? "revisão na fila" : "revisões na fila"}</p>
          </figcaption>
          <div className="reviews-distribution" aria-hidden="true">
            {deadlines.filter(({ count }) => count > 0).map(({ label, count, color }) =>
              <i key={label} style={{ flex: count, background: color }} />)}
          </div>
          <dl className="reviews-legend">
            {deadlines.map(({ label, count, color }) => (
              <div key={label}>
                <dt><i style={{ background: color }} />{label}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        </figure>
      </div>
    </section>
  );
}
