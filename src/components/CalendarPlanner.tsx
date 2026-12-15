import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  BookOpenCheck,
  CalendarClock,
  Clock3,
  Plus,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { chartTooltip } from "./ui/chartStyle";
import type { Update } from "./Protocol";
import { applyStudyPlan, capacity, frequencyDayStatus, fromOrdinal, ordinal, weekday, weekdays, type Plan } from "../utils/journey";
import { dateKey, displayDate } from "../utils/dates";
import { pacDuration } from "../utils/pac";
import { reviewQueue } from "../utils/retention";
import { activeEssays, essayLabel, essayTotal } from "../utils/essays";
import { moodFeedback } from "../utils/moodFeedback";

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
  isExam,
  planningOpen,
  onPlanningOpenChange,
}: {
  data: StudyData;
  update: Update;
  isExam: boolean;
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

  const daysToExam = plan.end ? Math.max(0, ordinal(plan.end) - ordinal(today)) : null;
  const journeyStart = ordinal(data.plan?.start || today);
  const journeyEnd = ordinal(data.plan?.end || today);
  const elapsedEnd = Math.min(ordinal(today), journeyEnd);
  const journeyDays = useMemo(
    () => Array.from({ length: Math.max(0, elapsedEnd - journeyStart + 1) }, (_, index) => fromOrdinal(journeyStart + index)),
    [elapsedEnd, journeyStart],
  );
  const visibleJourneyDays = journeyDays.slice(-56);
  const totalJourneyDays = Math.max(1, journeyEnd - journeyStart + 1);
  const journeyProgress = Math.min(100, Math.round(100 * journeyDays.length / totalJourneyDays));
  const remainingDays = data.plan?.end ? Math.max(0, journeyEnd - ordinal(today)) : null;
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
      const status = frequencyDayStatus(data, date, today);
      if (status === "present") series.present += 1;
      if (status === "missed") series.missed += 1;
      return series;
    },
    { present: 0, missed: 0 },
  );
  const recentDays = graphDays.slice(-14);
  const moodValues = recentDays
    .filter((date) => date >= (data.plan?.start ?? today))
    .map((date) => data.moods?.[date])
    .filter((value): value is number => !!value);
  const averageMood = moodValues.length ? moodValues.reduce((sum, value) => sum + value, 0) / moodValues.length : null;
  const moodReading = moodFeedback(moodValues);
  const moodSeries = recentDays.map((date) => ({
    date,
    mood: date >= (data.plan?.start ?? today) ? data.moods?.[date] ?? null : null,
  }));
  const attendanceStatus = (date: string) => frequencyDayStatus(data, date, today);
  const frequencyRate = frequency.present + frequency.missed
    ? Math.round(100 * frequency.present / (frequency.present + frequency.missed)) : null;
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
          <h2>{new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric" }).format(new Date(`${selectedDay}T12:00:00`)).replace(/^./, (letter) => letter.toLocaleUpperCase("pt-BR"))}</h2>
          <p>{daysToExam === null ? isExam ? "Defina a data da prova para calcular seu ritmo." : "Defina o prazo da meta para calcular seu ritmo." : "Planejamento e registros do período."}</p>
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
            <label>{isExam ? "Data da prova" : "Prazo da conquista"}<input type="date" required min={plan.start} value={plan.end} onChange={(event) => setPlan({ ...plan, end: event.target.value })} /></label>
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
          [Clock3, isExam ? "Horas até a prova" : "Horas até a meta", `${format(available.minutes / 60)}h`, "com sua disponibilidade atual"],
          [BookOpenCheck, "Tempo por conteúdo", `${format(available.minutes / 60 / unfinished)}h`, `${unfinished} conteúdos no percurso`],
          [BarChart3, "Ciclo do PAC", `${pacDuration / 60} min`, "tempo previsto para as 5 etapas"],
        ].map(([Icon, label, value, caption]) => {
          const MetricIcon = Icon as typeof Clock3;
          return <article key={String(label)}><MetricIcon aria-hidden="true" /><span>{label as string}</span><strong><AnimatedValue value={value as string} /></strong><small>{caption as string}</small></article>;
        })}
      </section>

      <section className="calendar-day-planner">
        <header><div><span className="section-eyebrow">SUA SEMANA</span><h2>Planejamento diário</h2></div><button type="button" onClick={() => selectActivity()}><Plus size={17} /> Adicionar plano</button></header>
        <div className="calendar-week-strip" aria-label="Dias da semana">
          {weekDays.map((date) => <button key={date} type="button" data-selected={date === selectedDay} data-today={date === today} onClick={() => setSelectedDay(date)}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong>{markedDays.has(date) && <i aria-label="Há atividade" />}</button>)}
        </div>
        <div className="calendar-agenda"><div><span>{selectedDay === today ? "HOJE" : "DIA SELECIONADO"}</span><h3>{displayDate(selectedDay)}</h3></div><div className="calendar-agenda-items">{!activities.length && <p>Sem blocos planejados. Crie um estudo, revisão ou simulado para este dia.</p>}{activities.map((activity) => <article key={activity.id} data-done={activity.done}><label><input type="checkbox" checked={activity.done} onChange={() => update((current) => ({ ...current, activities: current.activities?.map((item) => item.id === activity.id ? { ...item, done: !item.done } : item) }))} /><span><strong>{activity.title}</strong><small>{activity.kind ?? "estudo"} · {activity.minutes ?? 0} min</small></span></label><button type="button" onClick={() => selectActivity(activity.id)}>Editar</button></article>)}</div></div>
        {(cyclesOnDay.length > 0 || reviewsOnDay.length > 0 || essaysOnDay.length > 0) && (
          <ul className="calendar-pac-records" aria-label="Registros de estudo do dia">
            {essaysOnDay.map((essay) => <li key={essay.id}><strong>{essayLabel(essay)} · {essay.theme}</strong>
              <small>{essayTotal(essay) == null ? "Aguardando correção" : <>Corrigida · <AnimatedValue value={essayTotal(essay)!} /> pontos</>}</small></li>)}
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
        <header><div><span className="section-eyebrow">SEU PERCURSO</span><h2>Frequência e humor</h2><p>Desde {displayDate(data.plan?.start ?? today)}. Cada dia registrado aparece no percurso.</p></div><div className="calendar-journey-stat"><strong><AnimatedValue value={journeyDays.length} /></strong><span>dias vividos</span></div></header>
        <ChartReveal className="calendar-path" mountOnEnter={false}>{() => <>
          <div className="calendar-path-heading"><div><strong>Seu caminho até hoje</strong><span>{visibleJourneyDays.length < journeyDays.length ? `Últimos ${visibleJourneyDays.length} dias` : `${journeyDays.length} dias desde o início`}</span></div><div><strong><AnimatedValue value={remainingDays ?? "—"} /></strong><span>{remainingDays === null ? "defina uma data final" : "dias até a prova"}</span></div></div>
          <div className="calendar-path-track" role="progressbar" aria-label="Progresso do período da jornada" aria-valuemin={0} aria-valuemax={100} aria-valuenow={journeyProgress}><i style={{ width: `${journeyProgress}%` }} /></div>
          <div className="calendar-path-scale"><span>{displayDate(data.plan?.start ?? today)}</span><span>{data.plan?.end ? displayDate(data.plan.end) : "Defina o prazo"}</span></div>
          <div className="calendar-day-map" aria-label="Frequência desde o início da jornada">{visibleJourneyDays.map((date, index) => <button key={date} type="button" data-status={attendanceStatus(date)} style={{ animationDelay: `${index * 12}ms` }} title={`${displayDate(date)} · ${attendanceStatus(date)}`} aria-label={`${displayDate(date)} · ${attendanceStatus(date)}`} onClick={() => setSelectedDay(date)} />)}</div>
          <div className="calendar-path-legend"><span><i data-status="present" />Presença</span><span><i data-status="missed" />Falta</span><span><i data-status="rest" />Descanso</span></div>
        </>}</ChartReveal>
        <div className="calendar-charts">
          <article className="calendar-attendance-panel"><header><div><span>Presença · últimos 28 dias</span><strong><AnimatedValue value={frequencyRate == null ? "—" : `${frequencyRate}%`} /></strong></div><small><AnimatedValue value={frequency.present} /> ativos · <AnimatedValue value={frequency.missed} /> faltas</small></header>
            <ChartReveal className="calendar-frequency-progress" mountOnEnter={false}>{() => <>
              <i role="img" aria-label={frequencyRate == null ? "Sem dias avaliados desde o início" : `${frequencyRate}% de presença; meta de 100%`} style={{ width: `${frequencyRate ?? 0}%` }} /><em aria-hidden="true" />
            </>}</ChartReveal>
            <div className="calendar-progress-scale"><span>0%</span><span>Meta · 100%</span></div>
            <div className="calendar-daily-grid" aria-label="Presença dia a dia">
              {graphDays.map((date) => {
                const status = attendanceStatus(date);
                const label = { present: "Ativo", missed: "Falta", rest: "Descanso", pending: "Hoje", future: "Futuro", outside: "Antes do início" }[status];
                return <div key={date} className="calendar-daily-tile" data-status={status} title={`${displayDate(date)} · ${label}`} aria-label={`${displayDate(date)} · ${label}`}>
                  <small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong><span>{status === "present" ? "✓" : status === "missed" ? "×" : "—"}</span>
                </div>;
              })}
            </div><p>Verde: presença · Vermelho: falta · Cinza: fora do plano, descanso ou dia em aberto</p>
          </article>
          <article className="calendar-mood-panel"><header><div><span>Estado mental · últimos 14 dias</span><strong><AnimatedValue value={averageMood == null ? "—" : `${averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}/5`} /></strong></div><small>{moodValues.length} registros</small></header>
            {moodValues.length ? <ChartReveal className="calendar-mood-chart-frame">{(animate) => <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={moodSeries} margin={{ top: 15, right: 8, bottom: 0, left: -18 }}>
                <defs><linearGradient id="calendar-mood-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff2945" stopOpacity={0.84} /><stop offset="58%" stopColor="#b30928" stopOpacity={0.36} /><stop offset="100%" stopColor="#570615" stopOpacity={0.04} /></linearGradient></defs>
                <CartesianGrid stroke="#ffffff20" strokeDasharray="4 6" vertical={false} />
                <XAxis dataKey="date" tickFormatter={(value: string) => value.slice(8)} tickLine={false} axisLine={false} minTickGap={14} tick={{ fill: "#aaa2a9", fontSize: 11 }} />
                <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tickLine={false} axisLine={false} tick={{ fill: "#aaa2a9", fontSize: 11 }} />
                <Tooltip {...chartTooltip} labelFormatter={(value) => displayDate(String(value))} formatter={(value) => [`${value}/5`, "Estado mental"]} />
                {averageMood !== null && <ReferenceLine y={averageMood} stroke="#f4c876" strokeDasharray="5 5" strokeOpacity={0.7} />}
                <Area type="monotone" dataKey="mood" name="Estado mental" stroke="#ff2845" strokeWidth={3} fill="url(#calendar-mood-fill)" connectNulls={false} dot={{ r: 3, fill: "#ff2845", stroke: "#fff", strokeWidth: 1 }} activeDot={{ r: 6, fill: "#ff2845", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={1050} animationEasing="ease-out" />
              </AreaChart>
            </ResponsiveContainer>}</ChartReveal> : <p className="calendar-mood-empty">Registre como você se sentiu para ver sua evolução.</p>}
            <div className="calendar-mood-key"><span><i />Seu humor</span><span><i />Média · {averageMood === null ? "—" : averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}/5</span></div>
            <div className="calendar-mood-feedback" data-tone={moodReading.tone}><span>LEITURA DOS REGISTROS</span><strong>{moodReading.title}</strong><p>{moodReading.text}</p></div>
          </article>
        </div>
      </section>
    </section>
  );
}
