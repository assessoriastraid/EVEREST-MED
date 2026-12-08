import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  Clock3,
  Plus,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { applyStudyPlan, capacity, fromOrdinal, ordinal, weekday, weekdays, type Plan } from "../utils/journey";
import { dateKey, displayDate } from "../utils/dates";
import { pacDuration } from "../utils/pac";
import { reviewQueue } from "../utils/retention";
import { activeEssays, essayLabel, essayTotal } from "../utils/essays";

const format = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const durationValue = (minutes: number) =>
  `${String(Math.floor(Math.max(0, minutes) / 60)).padStart(2, "0")}:${String(Math.max(0, minutes) % 60).padStart(2, "0")}`;

const durationMinutes = (value: string) => {
  const [hours, minutes] = value.split(":").map(Number);
  return Math.min(1439, Math.max(0, (hours || 0) * 60 + (minutes || 0)));
};

const isoLabel = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric" })
    .format(new Date(`${iso}T12:00:00`))
    .replace(".", "");

export function CalendarPlanner({
  data,
  update,
  planningOpen,
  onPlanningOpenChange,
}: {
  data: StudyData;
  update: Update;
  planningOpen: boolean;
  onPlanningOpenChange: (open: boolean) => void;
}) {
  const today = dateKey();
  const [selectedDay, setSelectedDay] = useState(today);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [kind, setKind] = useState("estudo");
  const [minutes, setMinutes] = useState(60);
  const [editing, setEditing] = useState("");
  const [plan, setPlan] = useState<Plan>(
    data.plan ?? { start: today, end: "", mode: "prova", minutes: Array(7).fill(0) },
  );

  useEffect(() => {
    if (planningOpen)
      setPlan(data.plan ?? { start: today, end: "", mode: "prova", minutes: Array(7).fill(0) });
  }, [data.plan, planningOpen, today]);

  const start = Math.max(ordinal(today), ordinal(plan.start || today));
  const end = Math.max(start, ordinal(plan.end || today));
  const daysToExam = plan.end ? Math.max(0, end - ordinal(today)) : null;
  const journeyDays = useMemo(
    () => Array.from({ length: Math.max(1, end - start) }, (_, index) => fromOrdinal(start + index)),
    [end, start],
  );
  const weekDays = useMemo(() => {
    const weekStart = ordinal(selectedDay) - weekday(ordinal(selectedDay));
    return Array.from({ length: 7 }, (_, index) => fromOrdinal(weekStart + index));
  }, [selectedDay]);
  const activities = (data.activities ?? []).filter((activity) => activity.date === selectedDay);
  const upcomingReviews = useMemo(() => reviewQueue(data), [data.fiveStepSessions, data.reviewLog, data.reviewIntervals]);
  const cyclesOnDay = data.fiveStepSessions.filter((cycle) => cycle.date === selectedDay);
  const reviewsOnDay = upcomingReviews.filter((review) => review.due === selectedDay);
  const essays = useMemo(() => activeEssays(data), [data.essays, data.essayModuleEnabled]);
  const essaysOnDay = essays.filter((essay) => essay.date === selectedDay);
  const markedDays = new Set([
    ...(data.activities ?? []).map((activity) => activity.date),
    ...data.fiveStepSessions.map((cycle) => cycle.date),
    ...upcomingReviews.map((review) => review.due),
    ...essays.map((essay) => essay.date),
  ]);
  const available = capacity(plan, today);
  const unfinished = Math.max(
    1,
    data.topics.length - data.topics.filter((topic) => topic.status === "Dominado").length,
  );
  const graphDays = Array.from({ length: 28 }, (_, index) => fromOrdinal(ordinal(today) - 27 + index));
  const frequency = graphDays.reduce(
    (series, date) => {
      const planned = data.attendanceHistory[date] === "absent" || data.attendanceHistory[date] === "present" || !data.plan || data.calendarDaysRequired || data.plan.minutes[weekday(ordinal(date))] > 0;
      if (planned && date <= today) {
        if (data.attendanceHistory[date] === "present") series.present += 1;
        else if (date < today) series.missed += 1;
      }
      return series;
    },
    { present: 0, missed: 0 },
  );
  const recentDays = graphDays.slice(-14);
  const moodValues = recentDays.map((date) => data.moods?.[date]).filter((value): value is number => !!value);
  const averageMood = moodValues.length ? moodValues.reduce((sum, value) => sum + value, 0) / moodValues.length : null;
  const attendanceStatus = (date: string) => {
    if (data.attendanceHistory[date] === "present") return "present";
    if (date > today) return "future";
    if (data.attendanceHistory[date] === "absent") return "missed";
    const planned = !data.plan || data.calendarDaysRequired || data.plan.minutes[weekday(ordinal(date))] > 0;
    return planned ? "missed" : "rest";
  };
  const selectActivity = (id?: string) => {
    const activity = (data.activities ?? []).find((item) => item.id === id);
    if (!activity) {
      setTitle(""); setTopic(""); setKind("estudo"); setMinutes(60); setEditing("");
    } else {
      setTitle(activity.title); setTopic(activity.topicId); setKind(activity.kind ?? "estudo");
      setMinutes(activity.minutes ?? 0); setEditing(activity.id);
    }
    document.getElementById("daily-plan-form")?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  return (
    <section className="calendar-board">
      <section className="calendar-overview">
        <div>
          <span className="section-eyebrow"><CalendarClock size={14} /> PLANEJAMENTO DIÁRIO</span>
          <h2>{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(`${selectedDay}T12:00:00`))}</h2>
          <p>{daysToExam === null ? "Defina sua prova para calcular o seu ritmo." : "Planejamento e registros do período."}</p>
        </div>
        <button className="calendar-edit-plan" type="button" onClick={() => onPlanningOpenChange(!planningOpen)}>
          <CalendarClock size={17} /> {planningOpen ? "Fechar edição" : "Editar planejamento"}
        </button>
      </section>

      {planningOpen && <section className="calendar-plan-editor">
        <div><span className="section-eyebrow">BASE DA JORNADA</span><h3>Disponibilidade e prazo</h3></div>
        <form onSubmit={(event) => {
          event.preventDefault();
          update((current) => applyStudyPlan(current, plan, today));
          onPlanningOpenChange(false);
        }}>
          <div className="calendar-date-fields">
            <label>Começo<input type="date" required value={plan.start} onChange={(event) => setPlan({ ...plan, start: event.target.value })} /></label>
            <label>Data da prova<input type="date" required min={plan.start} value={plan.end} onChange={(event) => setPlan({ ...plan, end: event.target.value })} /></label>
          </div>
          <div className="calendar-week-hours" role="group" aria-labelledby="calendar-week-hours-title">
            <p id="calendar-week-hours-title" className="calendar-week-hours-title">Horas e minutos disponíveis por dia</p>
            <div className="calendar-week-hours-row">
              {weekdays.map((label, index) => <label key={label}><span>{label.slice(0, 3)}</span><input aria-label={`${label}, horas e minutos disponíveis`} type="time" step="60" value={durationValue(plan.minutes[index])} onChange={(event) => setPlan({ ...plan, minutes: plan.minutes.map((value, position) => position === index ? durationMinutes(event.target.value) : value) })} /></label>)}
            </div>
          </div>
          <button className="calendar-save-plan">Salvar planejamento</button>
        </form>
      </section>}

      <section className="calendar-rhythm" aria-label="Ritmo da jornada">
        {[
          [Clock3, "Horas até a prova", `${format(available.minutes / 60)}h`, "com sua disponibilidade atual"],
          [BookOpenCheck, "Tempo por conteúdo", `${format(available.minutes / 60 / unfinished)}h`, `${unfinished} conteúdos no percurso`],
          [BarChart3, "Ciclo do PAC", `${pacDuration / 60} min`, "tempo previsto para as 5 etapas"],
        ].map(([Icon, label, value, caption]) => {
          const MetricIcon = Icon as typeof Clock3;
          return <article key={String(label)}><MetricIcon aria-hidden="true" /><span>{label as string}</span><strong>{value as string}</strong><small>{caption as string}</small></article>;
        })}
      </section>

      <section className="calendar-day-planner">
        <header><div><span className="section-eyebrow">RADAR DA SEMANA</span><h2>Planejamento diário</h2></div><button type="button" onClick={() => selectActivity()}><Plus size={17} /> Adicionar plano</button></header>
        <div className="calendar-week-strip" aria-label="Dias da semana">
          {weekDays.map((date) => <button key={date} type="button" data-selected={date === selectedDay} data-today={date === today} onClick={() => setSelectedDay(date)}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong>{markedDays.has(date) && <i aria-label="Há atividade" />}</button>)}
        </div>
        <div className="calendar-agenda"><div><span>{selectedDay === today ? "HOJE" : "DIA SELECIONADO"}</span><h3>{displayDate(selectedDay)}</h3></div><div className="calendar-agenda-items">{!activities.length && <p>Sem blocos planejados. Crie um estudo, revisão ou simulado para este dia.</p>}{activities.map((activity) => <article key={activity.id} data-done={activity.done}><label><input type="checkbox" checked={activity.done} onChange={() => update((current) => ({ ...current, activities: current.activities?.map((item) => item.id === activity.id ? { ...item, done: !item.done } : item) }))} /><span><strong>{activity.title}</strong><small>{activity.kind ?? "estudo"} · {activity.minutes ?? 0} min</small></span></label><button type="button" onClick={() => selectActivity(activity.id)}>Editar</button></article>)}</div></div>
        {(cyclesOnDay.length > 0 || reviewsOnDay.length > 0 || essaysOnDay.length > 0) && (
          <ul className="calendar-pac-records" aria-label="Registros de estudo do dia">
            {essaysOnDay.map((essay) => <li key={essay.id}><strong>{essayLabel(essay)} · {essay.theme}</strong>
              <small>{essayTotal(essay) == null ? "Aguardando correção" : `Corrigida · ${essayTotal(essay)} pontos`}</small></li>)}
            {cyclesOnDay.map((cycle) => (
              <li key={cycle.id}>
                <strong>{cycle.topicName}</strong>
                <small>{cycle.pac ? "PAC" : "Ciclo de estudo"} · {cycle.interrupted ? "Interrompido" : cycle.passedValidation ? "Validado" : "Validação não alcançada"}</small>
              </li>
            ))}
            {reviewsOnDay.map((review) => (
              <li key={review.id}>
                <strong>{review.name || "Conteúdo arquivado"}</strong>
                <small>Revisão de retenção</small>
              </li>
            ))}
          </ul>
        )}
        <form id="daily-plan-form" className="calendar-activity-form" onSubmit={(event) => {
          event.preventDefault();
          const id = editing || crypto.randomUUID();
          update((current) => ({ ...current, activities: [...(current.activities ?? []).filter((activity) => activity.id !== id), { id, date: selectedDay, title: title.trim(), kind, minutes, topicId: topic, done: current.activities?.find((activity) => activity.id === id)?.done ?? false }] }));
          selectActivity();
        }}>
          <label>Atividade<input required placeholder="Ex.: revisão de genética" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <label>Conteúdo<select value={topic} onChange={(event) => setTopic(event.target.value)}><option value="">Atividade geral</option>{data.topics.map((item) => <option key={item.id} value={item.id}>{item.subjectName} · {item.name}</option>)}</select></label>
          <label>Tipo<select value={kind} onChange={(event) => setKind(event.target.value)}>{["estudo", "revisão", "avaliação", ...(data.essayModuleEnabled || kind === "redação" ? ["redação"] : [])].map((option) => <option key={option}>{option}</option>)}</select></label>
          <label>Minutos<input type="number" min="0" max="1440" value={minutes} onChange={(event) => setMinutes(+event.target.value)} /></label>
          <button>{editing ? "Salvar plano" : "Adicionar"}</button>
        </form>
      </section>

      <section className="calendar-tracking">
        <header><div><span className="section-eyebrow">SEU PERCURSO</span><h2>Frequência e humor</h2><p>Cada quadrado é um dia até a prova. Verde é presença e vermelho é falta.</p></div><strong>{journeyDays.length}<small> dias</small></strong></header>
        <div className="calendar-day-map" aria-label="Frequência até a prova">{journeyDays.map((date) => <button key={date} type="button" data-status={attendanceStatus(date)} title={`${displayDate(date)} · ${attendanceStatus(date)}`} aria-label={`${displayDate(date)} · ${attendanceStatus(date)}`} onClick={() => setSelectedDay(date)} />)}</div>
        <div className="calendar-charts">
          <article><header><div><span>Presença · últimos 28 dias</span><strong>{frequency.present + frequency.missed ? Math.round(100 * frequency.present / (frequency.present + frequency.missed)) : 0}%</strong></div><small>{frequency.present} ativos · {frequency.missed} ausentes</small></header>
            <div className="calendar-status-chart" role="img" aria-label="Presenças dos últimos 14 dias">
              {recentDays.map((date) => <div key={date} title={`${displayDate(date)} · ${attendanceStatus(date)}`}><i data-status={attendanceStatus(date)} /><small>{date.slice(-2)}</small></div>)}
            </div><p>Verde: ativo · Vermelho: inativo · Cinza: descanso</p>
          </article>
          <article><header><div><span>Estado mental · últimos 14 dias</span><strong>{averageMood == null ? "—" : `${averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}/5`}</strong></div><small>{moodValues.length} registros</small></header>
            <div className="calendar-mood-chart" role="img" aria-label="Estado mental registrado nos últimos 14 dias, escala de 1 a 5">
              {recentDays.map((date) => <div key={date} title={`${displayDate(date)} · ${data.moods?.[date] ? `${data.moods[date]}/5` : "sem registro"}`}><span><i style={{ height: `${data.moods?.[date] ? data.moods[date] / 5 * 100 : 0}%` }} /></span><small>{date.slice(-2)}</small></div>)}
            </div><p>Barras mais altas indicam melhor disposição.</p>
          </article>
        </div>
      </section>
    </section>
  );
}
