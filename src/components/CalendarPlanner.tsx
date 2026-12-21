import { useMemo, useState, type FormEvent } from "react";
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
import { DateFilterField } from "./ui/DateFilterField";
import "./calendar-refresh.css";

const planMinutes = pacDuration / 60;

const isoLabel = (iso: string) =>
  new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "numeric" })
    .format(new Date(`${iso}T12:00:00`))
    .replace(/[.,]/g, "");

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
            <div className="calendar-heatmap calendar-attendance-heatmap" aria-label="Mapa de calor da presença nos últimos 28 dias">
              <div className="calendar-heatmap-weekdays" aria-hidden="true">{["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}</div>
              <div className="calendar-heatmap-grid">
                {Array.from({ length: (weekday(ordinal(graphDays[0])) + 6) % 7 }, (_, index) => <i key={"pad-" + index} aria-hidden="true" />)}
                {graphDays.map((date) => {
                  const status = attendanceStatus(date);
                  const label = { present: "Presença", missed: "Falta", rest: "Descanso", pending: "Dia em aberto", future: "Futuro", outside: "Antes do início" }[status];
                  return <button key={date} type="button" data-status={status} title={displayDate(date) + " · " + label} aria-label={displayDate(date) + " · " + label} onClick={() => selectDay(date)} />;
                })}
              </div>
            </div>
            <div className="calendar-heatmap-legend"><span><i data-status="present" />Presença</span><span><i data-status="missed" />Falta</span><span><i data-status="rest" />Descanso ou aberto</span></div>
          </article>
          <article className="calendar-mood-panel">
            <header><div><span>Estado mental · últimos 14 dias</span><strong><AnimatedValue value={averageMood == null ? "—" : averageMood.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + "/5"} /></strong><small>{moodValues.length} registros</small></div></header>
            <div className="calendar-heatmap calendar-mood-heatmap" aria-label="Mapa de calor do estado mental nos últimos 14 dias">
              <div className="calendar-heatmap-weekdays" aria-hidden="true">{["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((day) => <span key={day}>{day}</span>)}</div>
              <div className="calendar-heatmap-grid">
                {Array.from({ length: (weekday(ordinal(recentDays[0])) + 6) % 7 }, (_, index) => <i key={"pad-" + index} aria-hidden="true" />)}
                {recentDays.map((date) => {
                  const mood = date >= (data.plan?.start ?? today) ? data.moods?.[date] : undefined;
                  const label = displayDate(date) + " · " + (mood ? "Humor " + mood + " de 5" : "Sem registro");
                  return <span key={date} role="img" data-level={mood ?? 0} title={label} aria-label={label} />;
                })}
              </div>
            </div>
            <div className="calendar-mood-scale"><span>Mais difícil</span><div>{[1, 2, 3, 4, 5].map((level) => <i key={level} data-level={level} aria-label={level + " de 5"} />)}</div><span>Mais disposto</span></div>
            <div className="calendar-mood-feedback" data-tone={moodReading.tone}><span>LEITURA DOS REGISTROS</span><strong>{moodReading.title}</strong><p>{moodReading.text}</p></div>
          </article>
        </div>
      </section>
    </section>
  );
}
