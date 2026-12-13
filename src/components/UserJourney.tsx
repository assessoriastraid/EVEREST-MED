import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Clock3, FileText, Save, Target, Trophy } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import type { LearningGoalConfig } from "../utils/learningGoals";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { capacity, indicators, newStudyPlan, ordinal, plannedHoursSeries, sameStudyPlan, weekdays, type Plan } from "../utils/journey";
import { chartTooltip } from "./ui/chartStyle";
import { competencies, plannedEssayCount } from "../utils/essays";
import { essayCompetencyTargets, estimatedAreaCorrect, examAreaTarget } from "../utils/goalTargets";
import { enemConfigFromLegacy } from "../utils/enemGoalSync";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import "./user-journey.css";

const weekOrder = [1, 2, 3, 4, 5, 6, 0];
const format = (number: number) => number.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const hours = (value: number) => `${format(value)} h`;
const shortDate = (date: string) => displayDate(date, { day: "2-digit", month: "2-digit" });
const duration = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
const timeValue = (value: number) => { const minutes = Math.min(1439, Math.max(0, value)); return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`; };
function minimum(plan: Plan) {
  const studyDays = plan.minutes.filter((value) => value > 0);
  return String(studyDays.length ? Math.min(...studyDays) : 60);
}

function JourneyProjection({ plan, data, today }: { plan: Plan; data: StudyData; today: string }) {
  const total = capacity(plan);
  const points = useMemo(() => plannedHoursSeries(plan, today), [plan, today]);
  const projection = useMemo(() => indicators({ ...data, plan }, today), [data, plan, today]);
  const remaining = points.at(-1)?.hours ?? 0;
  const maxDaily = Math.max(60, ...plan.minutes);

  return (
    <section className="user-journey-projection" aria-labelledby="user-projection-title">
      <h2 id="user-projection-title">Projeção da jornada</h2>
      <dl className="user-journey-metrics">
        <div><dt>Horas restantes</dt><dd><AnimatedValue value={points.length ? hours(remaining) : "—"} /></dd></div>
        <div><dt>Horas no período</dt><dd><AnimatedValue value={plan.end ? hours(total.minutes / 60) : "—"} /></dd></div>
        <div><dt>Horas por semana</dt><dd><AnimatedValue value={hours(total.week / 60)} /></dd></div>
        <div><dt>Dias de estudo no plano</dt><dd><AnimatedValue value={plan.end ? total.studyDays : "—"} /></dd></div>
      </dl>

      <figure className="user-journey-chart">
        <figcaption>Carga semanal</figcaption>
        <ChartReveal mountOnEnter={false}>{() => <ol className="user-journey-bars" aria-label="Horas de estudo por dia da semana">
          {weekOrder.map((day) => {
            const minutes = plan.minutes[day] ?? 0;
            return (
              <li key={day} aria-label={`${weekdays[day]}, ${minutes} minutos`}>
                <span aria-hidden="true">{duration(minutes)}</span>
                <div className="user-journey-bar-track" aria-hidden="true">
                  <div className="user-journey-bar" style={{ height: `${minutes * 100 / maxDaily}%` }} />
                </div>
                <span aria-hidden="true">{weekdays[day].slice(0, 3)}</span>
              </li>
            );
          })}
        </ol>}</ChartReveal>
      </figure>

      <figure className="user-journey-chart">
        <figcaption>Horas acumuladas até a meta</figcaption>
        {points.length > 0 ? (
          <ChartReveal className="user-journey-area">{(animate) => <div aria-label={`${hours(remaining)} projetadas até ${displayDate(plan.end)}`}>
            <ResponsiveContainer width="100%" height={184} minWidth={0} initialDimension={{ width: 380, height: 184 }}>
              <AreaChart data={points} margin={{ top: 9, right: 12, bottom: 2, left: 0 }}>
                <defs>
                  <linearGradient id="user-journey-hours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff2945" stopOpacity={0.86} />
                    <stop offset="58%" stopColor="#b30928" stopOpacity={0.38} />
                    <stop offset="100%" stopColor="#570615" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#ffffff18" vertical={false} />
                <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#c7c1c8", fontSize: 11 }} minTickGap={20} axisLine={false} tickLine={false} />
                <YAxis width={53} domain={[0, Math.max(1, remaining)]} tickFormatter={hours} tick={{ fill: "#c7c1c8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} labelFormatter={(date) => displayDate(String(date))}
                  formatter={(value) => [typeof value === "number" ? hours(value) : "—", "Horas acumuladas"]} />
                <Area type="linear" dataKey="hours" stroke="#ff2845" strokeWidth={3} fill="url(#user-journey-hours)"
                  isAnimationActive={animate} animationDuration={1200} animationEasing="ease-out" dot={points.length === 1 ? { r: 4 } : false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>}</ChartReveal>
        ) : <p className="user-journey-empty">{plan.end && plan.end < today ? "O prazo já passou. Ajuste a data para ver uma nova projeção." : "Defina o período para projetar suas horas de estudo."}</p>}
        {points.length > 0 && projection.estimate != null && (
          <dl className="user-journey-pace">
            <div><dt>Tempo estimado para o conteúdo restante</dt><dd><AnimatedValue value={hours(projection.estimate)} /></dd></div>
            {projection.rda != null && <div><dt>Ritmo necessário</dt><dd><AnimatedValue value={`${format(projection.rda)} conteúdos/semana`} /></dd></div>}
          </dl>
        )}
      </figure>
    </section>
  );
}

const examAreas = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"];

export function UserJourney({ name = "", objective, data, config, onSave, update, saving, saveFailed, section = "all" }: {
  name?: string;
  objective: string;
  data: StudyData;
  config: LearningGoalConfig;
  onSave: (name: string, objective: string, plan?: Plan) => void;
  update: Update;
  saving: boolean;
  saveFailed: boolean;
  section?: "all" | "plan" | "metrics";
}) {
  const today = dateKey();
  const [defaultPlan] = useState(newStudyPlan);
  const savedPlan = data.plan ?? defaultPlan;
  const [draftName, setName] = useState(name);
  const [draftObjective, setObjective] = useState(objective);
  const [plan, setPlan] = useState(savedPlan);
  const [daily, setDaily] = useState(() => timeValue(Number(minimum(savedPlan))));
  const [essayWeekly, setEssayWeekly] = useState(data.essaySettings?.weekly?.toString() ?? "");
  const [essayMonthly, setEssayMonthly] = useState(data.essaySettings?.monthly?.toString() ?? "");
  const [mockWeekly, setMockWeekly] = useState(data.examGoals?.mockWeekly?.toString() ?? "");
  const [mockMonthly, setMockMonthly] = useState(data.examGoals?.mockMonthly?.toString() ?? "");
  const [overallScore, setOverallScore] = useState(data.targetScore?.toString() ?? "");
  const [essayScore, setEssayScore] = useState(data.essaySettings?.target?.toString() ?? "");
  const [error, setError] = useState("");
  const [goalsNotice, setGoalsNotice] = useState("");
  const [goalsPending, setGoalsPending] = useState(false);
  const goalsWasSaving = useRef(false);
  const previousPlan = useRef(savedPlan);
  const previousProfile = useRef({ name, objective });
  const planChanged = !sameStudyPlan(savedPlan, plan);
  useEffect(() => {
    const before = previousPlan.current;
    if (!sameStudyPlan(before, savedPlan)) {
      if (section === "metrics") setPlan(savedPlan);
      else if (sameStudyPlan(plan, before)) {
        setPlan(savedPlan);
        setDaily(timeValue(Number(minimum(savedPlan))));
      }
    }
    previousPlan.current = savedPlan;
  }, [savedPlan, plan, section]);
  useEffect(() => {
    const before = previousProfile.current;
    if (before.name !== name) setName((current) => current === before.name ? name : current);
    if (before.objective !== objective) setObjective((current) => current === before.objective ? objective : current);
    previousProfile.current = { name, objective };
  }, [name, objective]);
  const dirty = planChanged || draftName.trim() !== name || draftObjective.trim() !== objective;
  const activeDays = plan.minutes.filter(Boolean).length;
  const essayTotal = plannedEssayCount(plan, { weekly: essayWeekly === "" ? undefined : Number(essayWeekly), monthly: essayMonthly === "" ? undefined : Number(essayMonthly) });
  const mockTotal = plannedEssayCount(plan, { weekly: mockWeekly === "" ? undefined : Number(mockWeekly), monthly: mockMonthly === "" ? undefined : Number(mockMonthly) });
  const areaTarget = examAreaTarget(overallScore === "" ? undefined : Number(overallScore), essayScore === "" ? undefined : Number(essayScore));
  const correctEstimate = estimatedAreaCorrect(areaTarget);
  const competenceTargets = essayCompetencyTargets(essayScore === "" ? undefined : Number(essayScore));

  useEffect(() => {
    if (!goalsPending) return;
    if (saving) { goalsWasSaving.current = true; return; }
    if (!goalsWasSaving.current && !saveFailed) return;
    setGoalsNotice(saveFailed ? "As metas ainda não foram salvas. Verifique o aviso de conexão acima e tente novamente." : "Metas salvas com sucesso.");
    setGoalsPending(false);
    goalsWasSaving.current = false;
  }, [goalsPending, saving, saveFailed]);

  function patchPlan(patch: Partial<Plan>) {
    setError("");
    setPlan((current) => ({ ...current, ...patch }));
  }

  function changeDaily(value: string) {
    setDaily(value);
    const [hours, rest] = value.split(":").map(Number);
    const minutes = hours * 60 + rest;
    if (Number.isInteger(minutes) && minutes > 0 && minutes < 1440) {
      patchPlan({ minutes: plan.minutes.map((day) => day ? minutes : 0) });
    }
  }

  function reset() {
    setName(name);
    setObjective(objective);
    setPlan(savedPlan);
    setDaily(timeValue(Number(minimum(savedPlan))));
    setError("");
  }

  return (
    <div className="user-journey">
      {section !== "metrics" && <form className="user-journey-form" onSubmit={(event) => {
        event.preventDefault();
        if (!dirty || !draftName.trim() || !draftObjective.trim()) return;
        if (planChanged && (!Number.isInteger(ordinal(plan.start)) || (plan.mode === "prova" && !plan.end) || (plan.end && (!Number.isInteger(ordinal(plan.end)) || plan.end < plan.start)) || !activeDays)) {
          setError("Defina um período válido e selecione pelo menos um dia de estudo.");
          return;
        }
        onSave(draftName.trim(), draftObjective.trim(), planChanged ? plan : undefined);
      }}>
        <h2>Perfil pessoal e plano de estudos</h2>
        <fieldset>
          <legend><Target size={17} aria-hidden="true" /> Perfil e objetivo</legend>
          <div className="user-journey-fields">
            <label>Nome<input autoComplete="given-name" required maxLength={90} pattern=".*\S.*" value={draftName} onChange={(event) => setName(event.target.value)} /></label>
            <label>Objetivo<input required maxLength={90} pattern=".*\S.*" value={draftObjective} onChange={(event) => setObjective(event.target.value)} /></label>
            <label className="user-journey-mode">Modalidade<select value={config.mode} disabled>
              <option value="prova">Preparação para prova</option>
              <option value="habilidade">Dominar nova habilidade</option>
            </select></label>
          </div>
        </fieldset>

        <fieldset>
          <legend><CalendarDays size={17} aria-hidden="true" /> Prazo</legend>
          <div className="user-journey-fields">
            <label>Data de início<input type="date" required={planChanged} value={plan.start} onChange={(event) => patchPlan({ start: event.target.value })} /></label>
            <label>Data prevista para {plan.mode === "prova" ? "a prova" : "atingir a meta (opcional)"}<input type="date" required={planChanged && plan.mode === "prova"} min={plan.start || undefined}
              value={plan.end} onChange={(event) => patchPlan({ end: event.target.value })} /></label>
          </div>
        </fieldset>

        <fieldset>
          <legend><Clock3 size={17} aria-hidden="true" /> Disponibilidade semanal</legend>
          <div className="user-journey-days" role="group" aria-label="Dias de estudo">
            {weekOrder.map((day) => (
              <button key={day} className="user-journey-day" type="button" aria-pressed={!!plan.minutes[day]} aria-label={weekdays[day]}
                onClick={() => patchPlan({ minutes: Array.from({ length: 7 }, (_, index) => {
                  if (day !== index) return plan.minutes[index] ?? 0;
                  return plan.minutes[index] ? 0 : Math.min(1440, Math.max(1, Number(daily) || 60));
                }) })}>
                {weekdays[day].slice(0, 3)}
                <small>{plan.minutes[day] ? duration(plan.minutes[day]) : "Folga"}</small>
              </button>
            ))}
          </div>
          <label className="user-journey-duration">Tempo disponível nos dias selecionados
            <input type="time" step="60" value={daily} onChange={(event) => changeDaily(event.target.value)} aria-describedby="user-duration-help" />
            <small id="user-duration-help">Defina horas e minutos para os dias marcados acima.</small>
          </label>
        </fieldset>

        {error && <p className="user-journey-error" role="alert">{error}</p>}
        <div className="user-journey-actions">
          {dirty && <button type="button" className="button-secondary" onClick={reset}>Descartar alterações</button>}
          <button type="submit" className="button-primary" disabled={!dirty}><Save size={17} aria-hidden="true" /> Salvar alterações</button>
        </div>
      </form>}
      {section !== "plan" && config.templateId === "enem" && <form className="user-journey-form user-goals" noValidate onInputCapture={() => setGoalsNotice("")} onSubmit={(event) => {
        event.preventDefault();
        if (!event.currentTarget.checkValidity()) {
          setGoalsNotice("Revise os campos destacados: use valores dentro dos limites indicados.");
          event.currentTarget.reportValidity();
          return;
        }
        const fields = new FormData(event.currentTarget);
        const optional = (key: string) => fields.get(key) === "" ? undefined : Number(fields.get(key));
        setGoalsNotice("Salvando metas…");
        setGoalsPending(true);
        update((current) => enemConfigFromLegacy({
          ...current,
          targetScore: overallScore === "" ? undefined : Number(overallScore),
          targetUnit: "Pontos ENEM",
          essaySettings: {
            ...current.essaySettings,
            weekly: optional("essayWeekly"),
            monthly: optional("essayMonthly"),
            count: essayTotal ?? undefined,
            target: essayScore === "" ? undefined : Number(essayScore),
            competenceTargets: competenceTargets ?? competencies.map(() => null),
          },
          examGoals: {
            mockCount: mockTotal ?? undefined,
            mockWeekly: optional("mockWeekly"),
            mockMonthly: optional("mockMonthly"),
            areaScores: areaTarget == null ? {} : Object.fromEntries(examAreas.map((area) => [area, areaTarget])),
            areaCorrect: correctEstimate == null ? {} : Object.fromEntries(examAreas.map((area) => [area, correctEstimate])),
          },
        }));
      }}>
        <div className="user-goals-heading"><span className="section-eyebrow">EVOLUÇÃO DA JORNADA</span><h2>Metas</h2><p>Seus objetivos alimentam os indicadores de redações e simulados.</p></div>
        <fieldset><legend><Trophy size={17} aria-hidden="true" /> Simulados e ENEM</legend><div className="user-goals-program">
          <div className="user-goals-total-card"><span>Total de simulados no período</span><output aria-live="polite"><AnimatedValue value={mockTotal ?? "—"} /></output><small>Calculado pelo seu plano</small></div>
          <div className="user-goals-controls">
            <label>Simulados por semana<input name="mockWeekly" type="number" min="0" max="100" value={mockWeekly} onChange={(event) => setMockWeekly(event.target.value)} /></label>
            <label>Simulados por mês<input name="mockMonthly" type="number" min="0" max="1000" value={mockMonthly} onChange={(event) => setMockMonthly(event.target.value)} /></label>
            <label>Nota geral desejada<input name="overallScore" type="number" min="0" max="1000" step="any" value={overallScore} onChange={(event) => setOverallScore(event.target.value)} /></label>
          </div>
        </div><p className="user-goals-help">O total considera o período, os dias disponíveis e a meta semanal; quando ela está vazia, usa a meta mensal.</p></fieldset>
        <fieldset><legend><Target size={17} aria-hidden="true" /> Metas por área</legend><div className="user-goals-areas">
          {examAreas.map((area) => <div className="user-goals-area" key={area}>
            <strong>{area}</strong>
            <div><span>Meta de nota</span><output><AnimatedValue value={areaTarget ?? "—"} /></output></div>
            <div><span>Acertos estimados</span><output><AnimatedValue value={correctEstimate == null ? "—" : `${correctEstimate} de 45`} /></output></div>
          </div>)}
        </div><p className="user-goals-help">A meta por área considera a média das quatro áreas e da redação. Os acertos são uma estimativa: a TRI não permite converter nota em um mínimo exato.</p></fieldset>
        <fieldset><legend><FileText size={17} aria-hidden="true" /> Redações</legend><div className="user-goals-program">
          <div className="user-goals-total-card"><span>Total de redações no período</span><output aria-live="polite"><AnimatedValue value={essayTotal ?? "—"} /></output><small>Calculado pelo seu plano</small></div>
          <div className="user-goals-controls">
            <label>Redações por semana<input name="essayWeekly" type="number" min="0" max="100" value={essayWeekly} onChange={(event) => setEssayWeekly(event.target.value)} /></label>
            <label>Redações por mês<input name="essayMonthly" type="number" min="0" max="1000" value={essayMonthly} onChange={(event) => setEssayMonthly(event.target.value)} /></label>
            <label>Nota desejada na redação<input name="essayScore" type="number" min="0" max="1000" value={essayScore} onChange={(event) => setEssayScore(event.target.value)} /></label>
          </div>
        </div><p className="user-goals-help">O total considera o período, os dias disponíveis e a meta semanal; quando ela está vazia, usa a meta mensal.</p></fieldset>
        <fieldset><legend><Target size={17} aria-hidden="true" /> Notas por competência da redação</legend><div className="user-goals-competencies">
          {competencies.map((item, index) => <div key={item.title}><span>C{index + 1} · {item.title}</span><output><AnimatedValue value={competenceTargets?.[index] ?? "—"} /></output></div>)}
        </div><p className="user-goals-help">A meta é distribuída em pontuações possíveis de 40 pontos por competência.</p></fieldset>
        <div className="user-journey-actions"><p className="user-goals-notice" role="status" aria-live="polite">{goalsNotice}</p><button className="button-primary" type="submit" disabled={saving}><Save size={17} /> {saving && goalsPending ? "Salvando…" : "Salvar metas"}</button></div>
      </form>}
      {section !== "plan" && <JourneyProjection plan={plan} data={data} today={today} />}
    </div>
  );
}
