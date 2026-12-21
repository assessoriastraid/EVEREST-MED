import { useMemo, useState } from "react";
import {
  BarChart3,
  BookOpenCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pencil,
  Plus,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import { AnimatedValue } from "./ui/AnimatedValue";
import type { Update } from "./Protocol";
import { capacity, curriculum, frequencyDayStatus, fromOrdinal, ordinal, weekday } from "../utils/journey";
import { dateKey, displayDate } from "../utils/dates";
import { pacContent } from "../utils/pac";
import { masteryEvidence, reviewQueue } from "../utils/retention";
import { activityContentKey, type StudyActivity } from "../utils/studyPlanActivities";
import { activeEssays, essayLabel, essayTotal } from "../utils/essays";
import { moodFeedback } from "../utils/moodFeedback";
import { DateFilterField } from "./ui/DateFilterField";
import "./calendar-refresh.css";

const format = (value: number) =>
  value.toLocaleString("pt-BR", { maximumFractionDigits: 1 });

const isoLabel = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric" })
    .format(new Date(`${iso}T12:00:00`))
    .replace(".", "");

export function CalendarPlanner({
  data,
  update,
  isExam,
}: {
  data: StudyData;
  update: Update;
  isExam: boolean;
}) {
  const today = dateKey();
  const [selectedDay, setSelectedDay] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [contentKey, setContentKey] = useState("");
  const [subject, setSubject] = useState("");
  const [pillar, setPillar] = useState("");
  const [kind, setKind] = useState("estudo");
  const [minutes, setMinutes] = useState(60);
  const [editing, setEditing] = useState("");
  const choices = useMemo(() => pacContent(data), [data.pillarsData, data.topics]);
  const subjects = [...new Set(choices.map((choice) => choice.topic.subjectName))];
  const subjectChoices = choices.filter((choice) => choice.topic.subjectName === subject);
  const pillars = [...new Map(subjectChoices.map((choice) => [choice.pillarLevel, choice.pillar])).entries()];
  const contentChoices = subjectChoices.filter((choice) => String(choice.pillarLevel) === pillar);
  const journeyStart = ordinal(data.plan?.start || today);
  const journeyEnd = ordinal(data.plan?.end || today);
  const elapsedEnd = Math.min(ordinal(today), journeyEnd);
  const journeyDays = useMemo(
    () => Array.from({ length: Math.max(0, elapsedEnd - journeyStart + 1) }, (_, index) => fromOrdinal(journeyStart + index)),
    [elapsedEnd, journeyStart],
  );
  const totalJourneyDays = Math.max(1, journeyEnd - journeyStart + 1);
  const journeyProgress = Math.min(100, Math.round(100 * journeyDays.length / totalJourneyDays));
  const remainingDays = data.plan?.end ? Math.max(0, journeyEnd - ordinal(today)) : null;
  const weekDays = useMemo(() => {
    const weekStart = ordinal(selectedDay) - weekday(ordinal(selectedDay));
    return Array.from({ length: 7 }, (_, index) => fromOrdinal(weekStart + index));
  }, [selectedDay]);
  const weekActivities = (data.activities ?? []).filter((activity) => weekDays.includes(activity.date));
  const weekMinutes = weekActivities.reduce((sum, activity) => sum + (activity.minutes ?? 0), 0);
  const weekDone = weekActivities.filter((activity) => activity.done).length;
  const upcomingReviews = useMemo(() => reviewQueue(data), [data.fiveStepSessions, data.reviewLog, data.reviewIntervals]);
  const cyclesOnDay = data.fiveStepSessions.filter((cycle) => cycle.date === selectedDay);
  const reviewsOnDay = upcomingReviews.filter((review) => review.due === selectedDay);
  const essays = useMemo(() => activeEssays(data), [data.essays, data.essayModuleEnabled]);
  const essaysOnDay = essays.filter((essay) => essay.date === selectedDay);
  const available = data.plan?.end ? capacity(data.plan, today) : { minutes: 0 };
  const evidence = masteryEvidence(data);
  const allContents = curriculum(data);
  const unfinished = allContents.filter((item) => !item.id || !evidence.get(item.id)).length;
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
  const attendanceStatus = (date: string) => frequencyDayStatus(data, date, today);
  const frequencyRate = frequency.present + frequency.missed
    ? Math.round(100 * frequency.present / (frequency.present + frequency.missed)) : null;
  const selectActivity = (id?: string) => {
    const activity = (data.activities ?? []).find((item) => item.id === id);
    if (!activity) {
      setTitle(""); setContentKey(""); setSubject(""); setPillar(""); setKind("estudo"); setMinutes(60); setEditing("");
    } else {
      const key = activityContentKey(activity, data.topics);
      const choice = choices.find((item) => item.key === key);
      setSelectedDay(activity.date);
      setTitle(activity.title); setContentKey(key); setSubject(choice?.topic.subjectName ?? ""); setPillar(choice ? String(choice.pillarLevel) : ""); setKind(activity.kind ?? "estudo");
      setMinutes(activity.minutes ?? 0); setEditing(activity.id);
    }
    setFormOpen(true);
    requestAnimationFrame(() => document.getElementById("daily-plan-form")?.scrollIntoView({ behavior: "smooth", block: "center" }));
  };
  const choiceFor = (activity: StudyActivity) => choices.find((choice) => choice.key === activityContentKey(activity, data.topics));

  return (
    <section className="calendar-board">
      <section className="calendar-rhythm" aria-label="Resumo do planejamento">
        {[
          [Clock3, isExam ? "Horas até a prova" : "Horas até a meta", data.plan?.end ? format(available.minutes / 60) + "h" : "—", "com sua disponibilidade atual"],
          [BookOpenCheck, "Tempo por conteúdo", data.plan?.end && unfinished ? format(available.minutes / 60 / unfinished) + "h" : "—", unfinished + " pendentes de " + allContents.length + " conteúdos"],
          [BarChart3, "Plano desta semana", format(weekMinutes / 60) + "h", weekActivities.length + " atividades · " + weekDone + " concluídas"],
        ].map(([Icon, label, value, caption]) => {
          const MetricIcon = Icon as typeof Clock3;
          return <article key={String(label)}><MetricIcon aria-hidden="true" /><span>{label as string}</span><strong><AnimatedValue value={value as string} /></strong><small>{caption as string}</small></article>;
        })}
      </section>

      <section className="calendar-day-planner">
        <header>
          <div><span className="section-eyebrow">SUA SEMANA</span><h2>Plano de estudos</h2><p>Organize matérias, pilares e conteúdos por dia. Marque cada atividade quando terminar.</p></div>
          <div className="calendar-plan-actions">
            <button type="button" className="calendar-view-plan" onClick={() => { setFormOpen(false); document.getElementById("calendar-week-list")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Ver plano</button>
            <button type="button" className="calendar-add-plan" onClick={() => selectActivity()}><Plus size={17} /> Adicionar plano</button>
          </div>
        </header>
        <div className="calendar-plan-toolbar">
          <div className="calendar-week-navigation">
            <button type="button" aria-label="Semana anterior" onClick={() => setSelectedDay(fromOrdinal(ordinal(selectedDay) - 7))}><ChevronLeft size={18} /></button>
            <strong>{displayDate(weekDays[0], { day: "numeric", month: "short" })} — {displayDate(weekDays[6], { day: "numeric", month: "short", year: "numeric" })}</strong>
            <button type="button" aria-label="Próxima semana" onClick={() => setSelectedDay(fromOrdinal(ordinal(selectedDay) + 7))}><ChevronRight size={18} /></button>
          </div>
          <DateFilterField label="Ir para data" value={selectedDay} onChange={setSelectedDay} />
        </div>
        <div className="calendar-week-strip" aria-label="Dias da semana">
          {weekDays.map((date) => {
            const count = weekActivities.filter((activity) => activity.date === date).length;
            return <button key={date} type="button" data-selected={date === selectedDay} data-today={date === today} aria-pressed={date === selectedDay} onClick={() => setSelectedDay(date)}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong><span>{count ? count + (count === 1 ? " plano" : " planos") : "Livre"}</span></button>;
          })}
        </div>
        <div className="calendar-week-summary"><strong>{weekActivities.length} {weekActivities.length === 1 ? "atividade" : "atividades"} na semana</strong><span>{weekDone} concluídas · {format(weekMinutes / 60)}h planejadas</span></div>
        <div id="calendar-week-list" className="calendar-week-list">
          {weekDays.map((date) => {
            const list = weekActivities.filter((activity) => activity.date === date).sort((a, b) => {
              const first = choiceFor(a);
              const second = choiceFor(b);
              return (first?.topic.subjectName ?? "").localeCompare(second?.topic.subjectName ?? "", "pt-BR") ||
                (first?.pillarLevel ?? 0) - (second?.pillarLevel ?? 0) || a.title.localeCompare(b.title, "pt-BR");
            });
            const dayMinutes = list.reduce((sum, activity) => sum + (activity.minutes ?? 0), 0);
            return <section className="calendar-plan-day" key={date} data-selected={date === selectedDay}>
              <header><div><span>{date === today ? "HOJE" : isoLabel(date).split(" ")[0]}</span><h3><time dateTime={date}>{displayDate(date, { day: "numeric", month: "long" })}</time></h3><small>{list.length ? list.length + " atividades · " + dayMinutes + " min" : "Dia livre"}</small></div><button type="button" onClick={() => { setSelectedDay(date); selectActivity(); }}><Plus size={15} /> Planejar</button></header>
              <div className="calendar-plan-day-items">
                {!list.length && <p>Sem atividades planejadas.</p>}
                {list.map((activity) => {
                  const choice = choiceFor(activity);
                  return <article key={activity.id} data-done={activity.done}>
                    <label className="calendar-plan-check"><input type="checkbox" checked={activity.done} onChange={() => update((current) => ({ ...current, activities: current.activities?.map((item) => item.id === activity.id ? { ...item, done: !item.done } : item) }))} /><span className="calendar-plan-check-icon"><Check size={14} /></span><span className="calendar-plan-card-copy"><small>{choice ? choice.topic.subjectName + " · Pilar " + String(choice.pillarLevel).padStart(2, "0") + " · " + choice.pillar : "Atividade geral"}</small><strong>{activity.title}</strong><em>{choice?.topic.name && choice.topic.name !== activity.title ? choice.topic.name + " · " : ""}{activity.kind ?? "estudo"} · {activity.minutes ?? 0} min</em></span></label>
                    <div className="calendar-plan-card-actions"><button type="button" onClick={() => selectActivity(activity.id)}><Pencil size={15} /> Editar</button><button type="button" aria-label={"Excluir " + activity.title} onClick={() => { if (window.confirm("Excluir esta atividade do plano?")) update((current) => ({ ...current, activities: current.activities?.filter((item) => item.id !== activity.id) })); }}>Excluir</button></div>
                  </article>;
                })}
              </div>
            </section>;
          })}
        </div>
        {formOpen && <form id="daily-plan-form" className="calendar-plan-form" onSubmit={(event) => {
          event.preventDefault();
          const chosen = choices.find((item) => item.key === contentKey);
          const cleanTitle = title.trim() || chosen?.topic.name || "";
          if (!cleanTitle || !Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return;
          const id = editing || crypto.randomUUID();
          update((current) => ({ ...current, activities: [...(current.activities ?? []).filter((activity) => activity.id !== id), { id, date: selectedDay, title: cleanTitle, kind, minutes, topicId: chosen?.topic.id ?? "", contentKey: chosen?.key, done: current.activities?.find((activity) => activity.id === id)?.done ?? false }] }));
          setFormOpen(false);
          setEditing("");
          setTitle("");
        }}>
          <div className="calendar-plan-form-heading"><div><span className="section-eyebrow">PLANO DO DIA</span><h3>{editing ? "Editar atividade" : "Adicionar atividade"}</h3><p>Escolha uma data e associe a atividade a um conteúdo da jornada.</p></div><button type="button" onClick={() => setFormOpen(false)}>Fechar</button></div>
          <div className="calendar-plan-form-grid">
            <label>Data<input type="date" required value={selectedDay} onChange={(event) => setSelectedDay(event.target.value)} /></label>
            <label>Tipo<select value={kind} onChange={(event) => setKind(event.target.value)}>{["estudo", "revisão", "avaliação", ...(data.essayModuleEnabled || kind === "redação" ? ["redação"] : [])].map((option) => <option key={option}>{option}</option>)}</select></label>
            <label>Minutos<input type="number" min="1" max="1440" required value={minutes} onChange={(event) => setMinutes(+event.target.value)} /></label>
            <label>Matéria<select value={subject} onChange={(event) => { setSubject(event.target.value); setPillar(""); setContentKey(""); }}><option value="">Atividade geral</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
            <label>Pilar<select value={pillar} disabled={!subject} required={!!subject} onChange={(event) => { setPillar(event.target.value); setContentKey(""); }}><option value="">Selecione o pilar</option>{pillars.map(([level, name]) => <option key={level} value={level}>Pilar {String(level).padStart(2, "0")} · {name}</option>)}</select></label>
            <label>Subpilar / conteúdo<select value={contentKey} disabled={!pillar} required={!!pillar} onChange={(event) => { const key = event.target.value; setContentKey(key); const choice = choices.find((item) => item.key === key); if (choice) setTitle(choice.topic.name); }}><option value="">Selecione o conteúdo</option>{contentChoices.map((choice) => <option key={choice.key} value={choice.key}>{choice.topic.name}</option>)}</select></label>
            <label className="calendar-plan-title">Atividade<input required placeholder="Ex.: Estudar genética e resolver questões" value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          </div>
          <div className="calendar-plan-form-actions"><button type="button" onClick={() => setFormOpen(false)}>Cancelar</button><button type="submit">{editing ? "Salvar alterações" : "Adicionar ao plano"}</button></div>
        </form>}
        {(cyclesOnDay.length > 0 || reviewsOnDay.length > 0 || essaysOnDay.length > 0) && <details className="calendar-records"><summary>Registros do dia selecionado · {displayDate(selectedDay)}</summary>
          <ul className="calendar-pac-records" aria-label="Registros de estudo do dia">
            {essaysOnDay.map((essay) => <li key={essay.id}><strong>{essayLabel(essay)} · {essay.theme}</strong><small>{essayTotal(essay) == null ? "Aguardando correção" : "Corrigida · " + essayTotal(essay) + " pontos"}</small></li>)}
            {cyclesOnDay.map((cycle) => <li key={cycle.id}><strong>{cycle.topicName}</strong><small>{cycle.pac ? "PAC" : "Ciclo de estudo"} · {cycle.interrupted ? "Interrompido" : cycle.passedValidation ? "Validado" : "Validação não alcançada"}</small></li>)}
            {reviewsOnDay.map((review) => <li key={review.id}><strong>{review.name || "Conteúdo arquivado"}</strong><small>Revisão de retenção</small></li>)}
          </ul>
        </details>}
      </section>

      <section className="calendar-tracking">
        <header><div><span className="section-eyebrow">SEU PERCURSO</span><h2>Frequência e humor</h2><p>Desde {displayDate(data.plan?.start ?? today)}. Cada dia registrado aparece no percurso.</p></div></header>
        <div className="calendar-journey-progress">
          <div><span>Dias vividos</span><strong><AnimatedValue value={journeyDays.length} /></strong></div>
          <div><span>{remainingDays === null ? "Prazo não definido" : isExam ? "Dias até a prova" : "Dias até o objetivo"}</span><strong><AnimatedValue value={remainingDays ?? "—"} /></strong></div>
          <div className="calendar-path-track" role="progressbar" aria-label="Progresso do período da jornada" aria-valuemin={0} aria-valuemax={100} aria-valuenow={journeyProgress}><i style={{ width: journeyProgress + "%" }} /></div>
          <div className="calendar-path-scale"><span>{displayDate(data.plan?.start ?? today)}</span><span>{data.plan?.end ? displayDate(data.plan.end) : "Defina o prazo em Usuário"}</span></div>
        </div>
        <div className="calendar-charts">
          <article className="calendar-attendance-panel">
            <header><div><span>Presença · últimos 28 dias</span><strong><AnimatedValue value={frequencyRate == null ? "—" : frequencyRate + "%"} /></strong><small>{frequency.present} presenças · {frequency.missed} faltas</small></div></header>
            <div className="calendar-frequency-progress" role="meter" aria-label="Taxa de presença" aria-valuemin={0} aria-valuemax={100} aria-valuenow={frequencyRate ?? 0}><i style={{ width: (frequencyRate ?? 0) + "%" }} /></div>
            <div className="calendar-heatmap calendar-attendance-heatmap" aria-label="Presença dia a dia nos últimos 28 dias">
              {graphDays.map((date) => {
                const status = attendanceStatus(date);
                const label = { present: "Presença", missed: "Falta", rest: "Descanso", pending: "Dia em aberto", future: "Futuro", outside: "Antes do início" }[status];
                return <button key={date} type="button" data-status={status} title={displayDate(date) + " · " + label} aria-label={displayDate(date) + " · " + label} onClick={() => setSelectedDay(date)}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong></button>;
              })}
            </div>
            <div className="calendar-heatmap-legend"><span><i data-status="present" />Presença</span><span><i data-status="missed" />Falta</span><span><i data-status="rest" />Descanso ou aberto</span></div>
          </article>
          <article className="calendar-mood-panel">
            <header><div><span>Estado mental · últimos 14 dias</span><strong><AnimatedValue value={averageMood == null ? "—" : averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "/5"} /></strong><small>{moodValues.length} registros</small></div></header>
            <div className="calendar-heatmap calendar-mood-heatmap" aria-label="Mapa de calor do estado mental nos últimos 14 dias">
              {recentDays.map((date) => {
                const mood = date >= (data.plan?.start ?? today) ? data.moods?.[date] : undefined;
                return <div key={date} data-level={mood ?? 0} title={displayDate(date) + " · " + (mood ? "Humor " + mood + " de 5" : "Sem registro")} aria-label={displayDate(date) + " · " + (mood ? "Humor " + mood + " de 5" : "Sem registro")}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong><span>{mood ? mood + "/5" : "—"}</span></div>;
              })}
            </div>
            <div className="calendar-mood-scale"><span>Mais difícil</span><div>{[1, 2, 3, 4, 5].map((level) => <i key={level} data-level={level} aria-label={level + " de 5"} />)}</div><span>Mais disposto</span></div>
            <div className="calendar-mood-feedback" data-tone={moodReading.tone}><span>LEITURA DOS REGISTROS</span><strong>{moodReading.title}</strong><p>{moodReading.text}</p></div>
          </article>
        </div>
      </section>
    </section>
  );
}
