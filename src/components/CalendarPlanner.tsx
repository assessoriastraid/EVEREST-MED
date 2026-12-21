import { useMemo, useState, type FormEvent } from "react";
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Pencil,
  Plus,
} from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import type { StudyArea } from "../types";
import { AnimatedValue } from "./ui/AnimatedValue";
import type { Update } from "./Protocol";
import { capacity, curriculum, frequencyDayStatus, fromOrdinal, ordinal, weekday } from "../utils/journey";
import { dateKey, displayDate } from "../utils/dates";
import { pacContent, pacDuration } from "../utils/pac";
import { masteryEvidence, reviewQueue } from "../utils/retention";
import { activityContentKey, formatStudyTime, type StudyActivity } from "../utils/studyPlanActivities";
import { activeEssays, essayLabel, essayTotal } from "../utils/essays";
import { moodFeedback } from "../utils/moodFeedback";
import { datesInRange, trackingRange, type TrackingPeriod } from "../utils/calendarTracking";
import { DateFilterField } from "./ui/DateFilterField";
import "./calendar-refresh.css";

const planMinutes = pacDuration / 60;

const isoLabel = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric" })
    .format(new Date(`${iso}T12:00:00`))
    .replace(/[.,]/g, "");

function TrackingFilters({ label, period, onPeriodChange, from, to, onFromChange, onToChange, max }: {
  label: string;
  period: TrackingPeriod;
  onPeriodChange: (value: TrackingPeriod) => void;
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  max?: string;
}) {
  return <div className="calendar-tracking-filters">
    <div className="calendar-tracking-presets" role="group" aria-label={"Período de " + label}>
      {([1, 7, 30] as const).map((days) => <button key={days} type="button" aria-pressed={period === days} onClick={() => onPeriodChange(days)}>{days === 1 ? "Hoje" : days + " dias"}</button>)}
      <button type="button" aria-pressed={period === "journey"} onClick={() => onPeriodChange("journey")}>Jornada</button>
      <button type="button" aria-pressed={period === "dates"} onClick={() => onPeriodChange("dates")}><CalendarDays size={14} aria-hidden="true" /> Datas</button>
    </div>
    {period === "dates" && <div className="calendar-tracking-dates">
      <DateFilterField label="Data inicial" value={from} max={max} onChange={onFromChange} />
      <DateFilterField label="Data final" value={to} max={max} onChange={onToChange} />
    </div>}
  </div>;
}

export function CalendarPlanner({
  data,
  update,
  isExam,
  onStartContent,
}: {
  data: StudyData;
  update: Update;
  isExam: boolean;
  onStartContent: (name: string, subject: string, level: number, area: StudyArea) => void;
}) {
  const today = dateKey();
  const [selectedDay, setSelectedDay] = useState(today);
  const [formOpen, setFormOpen] = useState(false);
  const [showWeekPlan, setShowWeekPlan] = useState(false);
  const [title, setTitle] = useState("");
  const [selectedContentKeys, setSelectedContentKeys] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [pillar, setPillar] = useState("");
  const [editing, setEditing] = useState("");
  const [presencePeriod, setPresencePeriod] = useState<TrackingPeriod>("journey");
  const [presenceFrom, setPresenceFrom] = useState(data.plan?.start ?? today);
  const [presenceTo, setPresenceTo] = useState(data.plan?.end ?? today);
  const [moodPeriod, setMoodPeriod] = useState<TrackingPeriod>(30);
  const [moodFrom, setMoodFrom] = useState(data.plan?.start ?? today);
  const [moodTo, setMoodTo] = useState(today);
  const choices = useMemo(() => pacContent(data), [data.pillarsData, data.topics]);
  const subjects = [...new Set(choices.map((choice) => choice.topic.subjectName))];
  const subjectChoices = choices.filter((choice) => choice.topic.subjectName === subject);
  const pillars = [...new Map(subjectChoices.map((choice) => [choice.pillarLevel, choice.pillar])).entries()];
  const pillarContents = data.pillarsData.find((item) => item.name === subject)?.levels
    .find((level) => String(level.level) === pillar)?.sublevels ?? [];
  const contentChoices = subjectChoices.filter((choice) => String(choice.pillarLevel) === pillar)
    .sort((a, b) => {
      const first = pillarContents.indexOf(a.topic.name);
      const second = pillarContents.indexOf(b.topic.name);
      return (first < 0 ? Number.MAX_SAFE_INTEGER : first) - (second < 0 ? Number.MAX_SAFE_INTEGER : second) ||
        a.topic.name.localeCompare(b.topic.name, "pt-BR");
    });
  const selectedContent = selectedContentKeys.flatMap((key) => {
    const choice = choices.find((item) => item.key === key);
    return choice ? [choice] : [];
  });
  const journeyStart = data.plan?.start ?? fromOrdinal(ordinal(today) - 29);
  const journeyEnd = data.plan?.end ?? today;
  const presenceRange = trackingRange(presencePeriod, today, journeyStart, journeyEnd, presenceFrom, presenceTo);
  const moodRange = trackingRange(moodPeriod, today, journeyStart, today, moodFrom, moodTo);
  const moodChartEnd = moodRange.to < today ? moodRange.to : today;
  const presenceDays = useMemo(() => datesInRange(presenceRange.from, presenceRange.to), [presenceRange.from, presenceRange.to]);
  const moodDays = useMemo(() => datesInRange(moodRange.from, moodChartEnd), [moodRange.from, moodChartEnd]);
  const weekDays = useMemo(() => {
    const weekStart = ordinal(selectedDay) - (weekday(ordinal(selectedDay)) + 6) % 7;
    return Array.from({ length: 7 }, (_, index) => fromOrdinal(weekStart + index));
  }, [selectedDay]);
  const weekActivities = (data.activities ?? []).filter((activity) => weekDays.includes(activity.date));
  const selectedActivities = weekActivities.filter((activity) => activity.date === selectedDay);
  const weekMinutes = weekActivities.length * planMinutes;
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
  const frequency = presenceDays.reduce(
    (series, date) => {
      const status = frequencyDayStatus(data, date, today);
      if (status === "present") series.present += 1;
      if (status === "missed") series.missed += 1;
      return series;
    },
    { present: 0, missed: 0 },
  );
  const moodValues = moodDays
    .filter((date) => date >= journeyStart)
    .map((date) => data.moods?.[date])
    .filter((value): value is number => typeof value === "number" && value >= 1 && value <= 5);
  const averageMood = moodValues.length ? moodValues.reduce((sum, value) => sum + value, 0) / moodValues.length : null;
  const moodReading = moodFeedback(moodValues);
  const moodSeries = moodDays.map((date) => {
    const value = data.moods?.[date];
    return { date, score: date >= journeyStart && typeof value === "number" && value >= 1 && value <= 5 ? value : null };
  });
  const attendanceStatus = (date: string) => frequencyDayStatus(data, date, today);
  const frequencyRate = frequency.present + frequency.missed
    ? Math.round(100 * frequency.present / (frequency.present + frequency.missed)) : null;
  const changePresencePeriod = (value: TrackingPeriod) => {
    if (value === "dates" && presencePeriod !== "dates") {
      setPresenceFrom(presenceRange.from);
      setPresenceTo(presenceRange.to);
    }
    setPresencePeriod(value);
  };
  const changeMoodPeriod = (value: TrackingPeriod) => {
    if (value === "dates" && moodPeriod !== "dates") {
      setMoodFrom(moodRange.from);
      setMoodTo(moodRange.to);
    }
    setMoodPeriod(value);
  };
  const selectDay = (date: string) => {
    setSelectedDay(date);
    setFormOpen(false);
    setEditing("");
  };
  const selectActivity = (id?: string) => {
    const activity = (data.activities ?? []).find((item) => item.id === id);
    if (!activity) {
      setTitle(""); setSelectedContentKeys([]); setSubject(subjects[0] ?? ""); setPillar(""); setEditing("");
    } else {
      const key = activityContentKey(activity, data.topics);
      const choice = choices.find((item) => item.key === key);
      setSelectedDay(activity.date);
      setTitle(activity.title); setSelectedContentKeys(choice ? [key] : []); setSubject(choice?.topic.subjectName ?? ""); setPillar(choice ? String(choice.pillarLevel) : ""); setEditing(activity.id);
    }
    setFormOpen(true);
  };
  const choiceFor = (activity: StudyActivity) => choices.find((choice) => choice.key === activityContentKey(activity, data.topics));
  const savePlan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (subject && !selectedContent.length) return;
    if (!subject && !title.trim()) return;
    update((current) => {
      const existing = (current.activities ?? []).find((activity) => activity.id === editing);
      const existingKey = existing ? activityContentKey(existing, current.topics) : "";
      const existingIndex = (current.activities ?? []).findIndex((activity) => activity.id === editing);
      const activities = (current.activities ?? []).filter((activity) => activity.id !== editing);
      const plannedToday = new Set(activities.filter((activity) => activity.date === selectedDay)
        .map((activity) => activityContentKey(activity, current.topics)));
      const additions = subject ? selectedContent
        .filter((choice) => !plannedToday.has(choice.key))
        .map((choice, index) => ({
          id: editing && index === 0 ? editing : crypto.randomUUID(),
          date: selectedDay,
          title: choice.topic.name,
          kind: "estudo",
          minutes: planMinutes,
          topicId: choice.topic.id ?? "",
          contentKey: choice.key,
          done: editing && index === 0 && choice.key === existingKey ? existing?.done ?? false : false,
        })) : [{
          id: editing || crypto.randomUUID(), date: selectedDay, title: title.trim(), kind: "estudo",
          minutes: planMinutes, topicId: "", done: existingKey ? false : existing?.done ?? false,
        }];
      if (!additions.length) return current;
      const at = existingIndex < 0 ? activities.length : existingIndex;
      return { ...current, activities: [...activities.slice(0, at), ...additions, ...activities.slice(at)] };
    });
    setFormOpen(false);
    setEditing("");
    setTitle("");
    setSelectedContentKeys([]);
  };

  return (
    <section className="calendar-board">
      <section className="calendar-rhythm" aria-label="Resumo do planejamento">
        {[
          [Clock3, isExam ? "Horas até a prova" : "Horas até a meta", data.plan?.end ? formatStudyTime(available.minutes) : "—", "com sua disponibilidade atual"],
          [BookOpenCheck, "Tempo por conteúdo", data.plan?.end && unfinished ? formatStudyTime(available.minutes / unfinished) : "—", unfinished + " pendentes de " + allContents.length + " conteúdos"],
          [BarChart3, "Plano desta semana", formatStudyTime(weekMinutes), weekActivities.length + " atividades · " + weekDone + " concluídas"],
        ].map(([Icon, label, value, caption]) => {
          const MetricIcon = Icon as typeof Clock3;
          return <article key={String(label)}><MetricIcon aria-hidden="true" /><span>{label as string}</span><strong><AnimatedValue value={value as string} /></strong><small>{caption as string}</small></article>;
        })}
      </section>

      <section className="calendar-day-planner">
        <header>
          <div><span className="section-eyebrow">SUA SEMANA</span><h2>Plano de estudos</h2><p>Organize matérias, pilares e conteúdos por dia. Marque cada atividade quando terminar.</p></div>
          <div className="calendar-plan-actions">
            <button type="button" className="calendar-view-plan" aria-expanded={showWeekPlan} onClick={() => setShowWeekPlan((value) => !value)}>{showWeekPlan ? "Ocultar semana" : "Ver plano"}</button>
            <button type="button" className="calendar-add-plan" onClick={() => selectActivity()}><Plus size={17} /> Adicionar plano</button>
          </div>
        </header>
        <div className="calendar-plan-toolbar">
          <div className="calendar-week-navigation">
            <button type="button" aria-label="Semana anterior" onClick={() => selectDay(fromOrdinal(ordinal(selectedDay) - 7))}><ChevronLeft size={18} /></button>
            <strong>{displayDate(weekDays[0], { day: "numeric", month: "short" })} — {displayDate(weekDays[6], { day: "numeric", month: "short", year: "numeric" })}</strong>
            <button type="button" aria-label="Próxima semana" onClick={() => selectDay(fromOrdinal(ordinal(selectedDay) + 7))}><ChevronRight size={18} /></button>
          </div>
          <DateFilterField label="Ir para data" value={selectedDay} onChange={selectDay} />
        </div>
        <div className="calendar-week-strip" aria-label="Dias da semana">
          {weekDays.map((date) => {
            const count = weekActivities.filter((activity) => activity.date === date).length;
            return <button key={date} type="button" data-selected={date === selectedDay} data-today={date === today} aria-pressed={date === selectedDay} onClick={() => selectDay(date)}><small>{isoLabel(date).split(" ")[0]}</small><strong>{date.slice(-2)}</strong><span>{count ? count + (count === 1 ? " plano" : " planos") : "Livre"}</span></button>;
          })}
        </div>
        <div className="calendar-week-summary"><strong>{weekActivities.length} {weekActivities.length === 1 ? "atividade" : "atividades"} na semana</strong><span>{weekDone} concluídas · {formatStudyTime(weekMinutes)} planejadas</span></div>
        <section id="calendar-week-list" className="calendar-plan-day" aria-label="Plano do dia selecionado">
          <header>
            <div><span>{selectedDay === today ? "HOJE" : isoLabel(selectedDay).split(" ")[0]}</span><h3><time dateTime={selectedDay}>{displayDate(selectedDay, { day: "numeric", month: "long", year: "numeric" })}</time></h3><small>{selectedActivities.length ? selectedActivities.length + (selectedActivities.length === 1 ? " conteúdo" : " conteúdos") + " · ciclo de 70 min cada" : "Dia livre"}</small></div>
            <button type="button" onClick={() => selectActivity()}><Plus size={15} /> Planejar</button>
          </header>
          <div className="calendar-plan-day-items" data-has-plans={selectedActivities.length > 0} data-multiple={selectedActivities.length > 1}>
            {!selectedActivities.length && !formOpen && <p>Sem conteúdos planejados para este dia.</p>}
            {selectedActivities.map((activity, index) => {
              const choice = choiceFor(activity);
              return <article key={activity.id} data-done={activity.done}>
                <span className="calendar-plan-sequence" role="img" aria-label={"Etapa " + (index + 1) + " de " + selectedActivities.length}>{String(index + 1).padStart(2, "0")}</span>
                <div className="calendar-plan-card-copy">
                  <small>{choice ? choice.topic.subjectName + " · Pilar " + String(choice.pillarLevel).padStart(2, "0") + " · " + choice.pillar : "Atividade geral"}</small>
                  <strong>{activity.title}</strong>
                  <em>{activity.done ? "Concluído" : "A fazer"} · 70 min</em>
                </div>
                <div className="calendar-plan-card-actions">
                  <button type="button" className="calendar-done-action" aria-pressed={activity.done} onClick={() => update((current) => ({ ...current, activities: current.activities?.map((item) => item.id === activity.id ? { ...item, done: !item.done } : item) }))}><Check size={15} /> {activity.done ? "Feito" : "OK"}</button>
                  {choice && <button type="button" className="calendar-start-action" onClick={() => onStartContent(choice.topic.name, choice.topic.subjectName, choice.pillarLevel, choice.topic.area)}><BookOpenCheck size={15} /> Começar a estudar</button>}
                  <button type="button" onClick={() => selectActivity(activity.id)}><Pencil size={15} /> Editar</button>
                  <button type="button" aria-label={"Excluir " + activity.title} onClick={() => { if (window.confirm("Excluir esta atividade do plano?")) update((current) => ({ ...current, activities: current.activities?.filter((item) => item.id !== activity.id) })); }}>Excluir</button>
                </div>
              </article>;
            })}
          </div>
          {formOpen && <form id="daily-plan-form" className="calendar-plan-form" onSubmit={savePlan}>
            <div className="calendar-plan-form-heading"><div><span className="section-eyebrow">PLANO DO DIA · {displayDate(selectedDay)}</span><h3>{editing ? "Editar conteúdo" : "Adicionar conteúdos"}</h3><p>Escolha matéria e pilar, depois marque os conteúdos. Cada um terá 70 minutos.</p></div><button type="button" onClick={() => setFormOpen(false)}>Fechar</button></div>
            <div className="calendar-plan-form-grid">
              <label>Matéria<select value={subject} onChange={(event) => { setSubject(event.target.value); setPillar(""); setSelectedContentKeys([]); }}><option value="">Atividade geral</option>{subjects.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
              <label>Pilar<select value={pillar} disabled={!subject} required={!!subject} onChange={(event) => setPillar(event.target.value)}><option value="">Selecione o pilar</option>{pillars.map(([level, name]) => <option key={level} value={level}>Pilar {String(level).padStart(2, "0")} · {name}</option>)}</select></label>
              {subject && pillar && <fieldset className="calendar-content-picker">
                <legend>Subpilares / conteúdos <small>Selecione um ou mais</small></legend>
                <div className="calendar-content-options">
                  {contentChoices.map((choice, index) => {
                    const planned = (data.activities ?? []).filter((activity) => activity.id !== editing && activityContentKey(activity, data.topics) === choice.key);
                    const alreadyToday = planned.some((activity) => activity.date === selectedDay);
                    const anotherDay = planned.find((activity) => activity.date !== selectedDay);
                    const checked = selectedContentKeys.includes(choice.key);
                    const selectedPosition = selectedContentKeys.indexOf(choice.key);
                    return <label key={choice.key} className="calendar-content-option" data-checked={checked} data-planned={alreadyToday}>
                      <input type="checkbox" value={choice.key} checked={checked} disabled={alreadyToday} onChange={() => setSelectedContentKeys((current) => current.includes(choice.key) ? current.filter((key) => key !== choice.key) : [...current, choice.key])} />
                      <span className="calendar-content-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                      <span className="calendar-content-name">{choice.topic.name}</span>
                      <small>{alreadyToday ? "Já no plano deste dia" : checked ? (selectedPosition + 1) + "º na sequência" : anotherDay ? "Também em " + displayDate(anotherDay.date, { day: "2-digit", month: "2-digit" }) : ""}</small>
                    </label>;
                  })}
                </div>
              </fieldset>}
              {!!selectedContent.length && <div className="calendar-content-selected">
                <strong>{selectedContent.length} {selectedContent.length === 1 ? "conteúdo selecionado" : "conteúdos selecionados"}</strong>
                <div>{selectedContent.map((choice, index) => <button key={choice.key} type="button" onClick={() => setSelectedContentKeys((current) => current.filter((key) => key !== choice.key))}><b>{String(index + 1).padStart(2, "0")}</b> {choice.topic.name} ×</button>)}</div>
              </div>}
              {!subject && <label className="calendar-plan-title">Atividade<input required placeholder="Ex.: resolver questões" value={title} onChange={(event) => setTitle(event.target.value)} /></label>}
            </div>
            <div className="calendar-plan-form-actions"><button type="button" onClick={() => setFormOpen(false)}>Cancelar</button><button type="submit">{editing ? "Salvar alterações" : selectedContent.length > 1 ? "Adicionar " + selectedContent.length + " conteúdos" : "Adicionar ao plano"}</button></div>
          </form>}
        </section>
        {showWeekPlan && <div className="calendar-week-overview" aria-label="Conteúdos planejados na semana">
          {!weekActivities.length && <p>Nenhum conteúdo planejado nesta semana.</p>}
          {weekDays.filter((date) => weekActivities.some((activity) => activity.date === date)).map((date) => (
            <button key={date} type="button" onClick={() => selectDay(date)}>
              <span>{displayDate(date, { weekday: "short", day: "numeric", month: "short" })}</span>
              <strong>{weekActivities.filter((activity) => activity.date === date).map((activity) => activity.title).join(" · ")}</strong>
            </button>
          ))}
        </div>}
        {(cyclesOnDay.length > 0 || reviewsOnDay.length > 0 || essaysOnDay.length > 0) && <details className="calendar-records"><summary>Registros do dia selecionado · {displayDate(selectedDay)}</summary>
          <ul className="calendar-pac-records" aria-label="Registros de estudo do dia">
            {essaysOnDay.map((essay) => <li key={essay.id}><strong>{essayLabel(essay)} · {essay.theme}</strong><small>{essayTotal(essay) == null ? "Aguardando correção" : "Corrigida · " + essayTotal(essay) + " pontos"}</small></li>)}
            {cyclesOnDay.map((cycle) => <li key={cycle.id}><strong>{cycle.topicName}</strong><small>{cycle.pac ? "PAC" : "Ciclo de estudo"} · {cycle.interrupted ? "Interrompido" : cycle.passedValidation ? "Validado" : "Validação não alcançada"}</small></li>)}
            {reviewsOnDay.map((review) => <li key={review.id}><strong>{review.name || "Conteúdo arquivado"}</strong><small>Revisão de retenção</small></li>)}
          </ul>
        </details>}
      </section>

      <section className="calendar-tracking">
        <header><div><span className="section-eyebrow">SEU PERCURSO</span><h2>Frequência e humor</h2><p>Acompanhe suas presenças e os registros de como você se sentiu.</p></div></header>
        <div className="calendar-charts">
          <article className="calendar-attendance-panel">
            <header className="calendar-tracking-heading">
              <div><h3>Presença</h3><p>Um quadrado para cada dia do período.</p></div>
              <div className="calendar-tracking-value"><strong><AnimatedValue value={frequencyRate == null ? "—" : frequencyRate + "%"} /></strong><small>{frequency.present} presenças · {frequency.missed} faltas</small></div>
            </header>
            <TrackingFilters label="presença" period={presencePeriod} onPeriodChange={changePresencePeriod} from={presenceFrom} to={presenceTo} onFromChange={(value) => { if (value) { setPresenceFrom(value); if (value > presenceTo) setPresenceTo(value); } }} onToChange={(value) => { if (value) { setPresenceTo(value); if (value < presenceFrom) setPresenceFrom(value); } }} />
            <div className="calendar-attendance-range"><span>{displayDate(presenceRange.from)} — {displayDate(presenceRange.to)}</span><span>{presenceDays.length.toLocaleString("pt-BR")} dias</span></div>
            <div className="calendar-attendance-grid" data-long={presenceDays.length > 60} role="group" aria-label="Presença dia a dia no período">
              {presenceDays.map((date) => {
                const status = attendanceStatus(date);
                const label = { present: "Presença", missed: "Falta", rest: "Descanso", pending: "Dia em aberto", future: "Dia futuro", outside: "Antes do início" }[status];
                return <span key={date} role="img" data-status={status} data-today={date === today} title={displayDate(date) + " · " + label} aria-label={displayDate(date) + " · " + label} />;
              })}
            </div>
            <div className="calendar-heatmap-legend"><span><i data-status="present" />Presença</span><span><i data-status="missed" />Falta</span><span><i data-status="rest" />Descanso ou aberto</span><span><i data-status="future" />Dia futuro</span></div>
          </article>
          <article className="calendar-mood-panel">
            <header className="calendar-tracking-heading">
              <div><h3>Estado mental</h3><p>Notas diárias de 1 a 5; pontos mais altos indicam maior disposição.</p></div>
              <div className="calendar-tracking-value"><strong><AnimatedValue value={averageMood == null ? "—" : averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "/5"} /></strong><small>{moodValues.length} registros</small></div>
            </header>
            <TrackingFilters label="estado mental" period={moodPeriod} onPeriodChange={changeMoodPeriod} from={moodFrom} to={moodTo} max={today} onFromChange={(value) => { if (value && value <= today) { setMoodFrom(value); if (value > moodTo) setMoodTo(value); } }} onToChange={(value) => { if (value && value <= today) { setMoodTo(value); if (value < moodFrom) setMoodFrom(value); } }} />
            <div className="calendar-mood-chart" role="img" aria-label={"Evolução do estado mental de " + displayDate(moodRange.from) + " a " + displayDate(moodChartEnd)}>
              {moodValues.length ? <ResponsiveContainer width="100%" height={220}>
                <LineChart data={moodSeries} margin={{ top: 12, right: 14, bottom: 4, left: -18 }}>
                  <CartesianGrid stroke="#ffffff1c" vertical={false} />
                  <XAxis dataKey="date" minTickGap={32} tickLine={false} axisLine={false} tick={{ fill: "#aaa4aa", fontSize: 10 }} tickFormatter={(value) => displayDate(String(value), { day: "2-digit", month: "2-digit" })} />
                  <YAxis domain={[1, 5]} ticks={[1, 2, 3, 4, 5]} tickLine={false} axisLine={false} tick={{ fill: "#aaa4aa", fontSize: 10 }} />
                  <Tooltip labelFormatter={(value) => displayDate(String(value))} formatter={(value) => [value == null ? "—" : String(value) + "/5", "Humor"]} contentStyle={{ background: "#161217", border: "1px solid #ffffff35", borderRadius: 10, color: "#fff" }} />
                  <Line dataKey="score" name="Humor" type="monotone" stroke="#f02b46" strokeWidth={3} dot={{ r: 3, fill: "#f02b46", stroke: "#fff", strokeWidth: 1 }} activeDot={{ r: 5 }} connectNulls={false} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer> : <p className="calendar-mood-empty">Sem registros de humor neste período.</p>}
            </div>
            <div className="calendar-mood-chart-note"><span>{displayDate(moodRange.from)} — {displayDate(moodChartEnd)}</span><span>Mais alto = mais disposição</span></div>
            <div className="calendar-mood-feedback" data-tone={moodReading.tone}><span>LEITURA DOS REGISTROS</span><strong>{moodReading.title}</strong><p>{moodReading.text}</p></div>
          </article>
        </div>
      </section>
    </section>
  );
}
