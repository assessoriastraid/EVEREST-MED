import { useMemo, useState } from "react";
import { CalendarDays, Clock3, FileText, Save, Target, Trophy } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import { capacity, indicators, newStudyPlan, ordinal, plannedHoursSeries, sameStudyPlan, weekdays, type Plan } from "../utils/journey";
import { chartTooltip } from "./ui/chartStyle";
import { competencies, defaultEssayCategories, driveFolder, normalizeEssayText, type EssayCategory } from "../utils/essays";
import "./user-journey.css";

const weekOrder = [1, 2, 3, 4, 5, 6, 0];
const format = (number: number) => number.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const hours = (value: number) => `${format(value)} h`;
const shortDate = (date: string) => displayDate(date, { day: "2-digit", month: "2-digit" });
const duration = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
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
        <div><dt>Horas restantes</dt><dd>{points.length ? hours(remaining) : "—"}</dd></div>
        <div><dt>Horas no período</dt><dd>{plan.end ? hours(total.minutes / 60) : "—"}</dd></div>
        <div><dt>Horas por semana</dt><dd>{hours(total.week / 60)}</dd></div>
        <div><dt>Dias de estudo no plano</dt><dd>{plan.end ? total.studyDays : "—"}</dd></div>
      </dl>

      <figure className="user-journey-chart">
        <figcaption>Carga semanal</figcaption>
        <ol className="user-journey-bars" aria-label="Horas de estudo por dia da semana">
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
        </ol>
      </figure>

      <figure className="user-journey-chart">
        <figcaption>Horas acumuladas até a meta</figcaption>
        {points.length > 0 ? (
          <div className="user-journey-area" aria-label={`${hours(remaining)} projetadas até ${displayDate(plan.end)}`}>
            <ResponsiveContainer width="100%" height={184} minWidth={0} initialDimension={{ width: 380, height: 184 }}>
              <AreaChart data={points} margin={{ top: 9, right: 12, bottom: 2, left: 0 }}>
                <defs>
                  <linearGradient id="user-journey-hours" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff2439" stopOpacity={0.37} />
                    <stop offset="100%" stopColor="#ff2439" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="#ffffff18" vertical={false} />
                <XAxis dataKey="date" tickFormatter={shortDate} tick={{ fill: "#c7c1c8", fontSize: 11 }} minTickGap={20} axisLine={false} tickLine={false} />
                <YAxis width={53} domain={[0, Math.max(1, remaining)]} tickFormatter={hours} tick={{ fill: "#c7c1c8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip {...chartTooltip} labelFormatter={(date) => displayDate(String(date))}
                  formatter={(value) => [typeof value === "number" ? hours(value) : "—", "Horas acumuladas"]} />
                <Area type="linear" dataKey="hours" stroke="#ff2439" strokeWidth={2.5} fill="url(#user-journey-hours)"
                  isAnimationActive={false} dot={points.length === 1 ? { r: 4 } : false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="user-journey-empty">{plan.end && plan.end < today ? "O prazo já passou. Ajuste a data para ver uma nova projeção." : "Defina o período para projetar suas horas de estudo."}</p>}
        {points.length > 0 && projection.estimate != null && (
          <dl className="user-journey-pace">
            <div><dt>Tempo estimado para o conteúdo restante</dt><dd>{hours(projection.estimate)}</dd></div>
            {projection.rda != null && <div><dt>Ritmo necessário</dt><dd>{format(projection.rda)} conteúdos/semana</dd></div>}
          </dl>
        )}
      </figure>
    </section>
  );
}

const examAreas = ["Linguagens", "Ciências Humanas", "Ciências da Natureza", "Matemática"];

export function UserJourney({ name = "", objective, data, onSave, update }: {
  name?: string;
  objective: string;
  data: StudyData;
  onSave: (name: string, objective: string, plan?: Plan) => void;
  update: Update;
}) {
  const today = dateKey();
  const [defaultPlan] = useState(newStudyPlan);
  const savedPlan = data.plan ?? defaultPlan;
  const [draftName, setName] = useState(name);
  const [draftObjective, setObjective] = useState(objective);
  const [plan, setPlan] = useState(savedPlan);
  const [daily, setDaily] = useState(() => minimum(savedPlan));
  const [error, setError] = useState("");
  const [goalsError, setGoalsError] = useState("");
  const [driveAddress, setDriveAddress] = useState(data.driveUrl ?? "");
  const [categories, setCategories] = useState<EssayCategory[]>(data.essaySettings?.categories ?? defaultEssayCategories);
  const [newCategory, setNewCategory] = useState("");
  const planChanged = !sameStudyPlan(savedPlan, plan);
  const dirty = planChanged || draftName.trim() !== name || draftObjective.trim() !== objective;
  const activeDays = plan.minutes.filter(Boolean).length;

  function patchPlan(patch: Partial<Plan>) {
    setError("");
    setPlan((current) => ({ ...current, ...patch }));
  }

  function changeDaily(value: string) {
    setDaily(value);
    const minutes = Number(value);
    if (Number.isInteger(minutes) && minutes > 0 && minutes <= 1440) {
      patchPlan({ minutes: plan.minutes.map((day) => day ? minutes : 0) });
    }
  }

  function reset() {
    setName(name);
    setObjective(objective);
    setPlan(savedPlan);
    setDaily(minimum(savedPlan));
    setError("");
  }

  return (
    <div className="user-journey">
      <form className="user-journey-form" onSubmit={(event) => {
        event.preventDefault();
        if (!dirty || !draftName.trim() || !draftObjective.trim()) return;
        if (planChanged && (!Number.isInteger(ordinal(plan.start)) || !Number.isInteger(ordinal(plan.end)) || plan.end < plan.start || !activeDays)) {
          setError("Defina um período válido e selecione pelo menos um dia de estudo.");
          return;
        }
        onSave(draftName.trim(), draftObjective.trim(), planChanged ? plan : undefined);
      }}>
        <h2>Seu plano de estudos</h2>
        <fieldset>
          <legend><Target size={17} aria-hidden="true" /> Perfil e objetivo</legend>
          <div className="user-journey-fields">
            <label>Nome<input autoComplete="given-name" required maxLength={90} pattern=".*\S.*" value={draftName} onChange={(event) => setName(event.target.value)} /></label>
            <label>Objetivo<input required maxLength={90} pattern=".*\S.*" value={draftObjective} onChange={(event) => setObjective(event.target.value)} /></label>
            <label className="user-journey-mode">Modalidade<select value={plan.mode} onChange={(event) => patchPlan({ mode: event.target.value as Plan["mode"] })}>
              <option value="prova">Preparação para prova</option>
              <option value="habilidade">Dominar nova habilidade</option>
            </select></label>
          </div>
        </fieldset>

        <fieldset>
          <legend><CalendarDays size={17} aria-hidden="true" /> Prazo</legend>
          <div className="user-journey-fields">
            <label>Data de início<input type="date" required={planChanged} value={plan.start} onChange={(event) => patchPlan({ start: event.target.value })} /></label>
            <label>Data prevista para {plan.mode === "prova" ? "a prova" : "atingir a meta"}<input type="date" required={planChanged} min={plan.start || undefined}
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
          <label className="user-journey-duration">Compromisso mínimo diário
            <span className="user-journey-input-unit"><input type="number" inputMode="numeric" min={1} max={1440} required value={daily}
              onChange={(event) => changeDaily(event.target.value)} aria-describedby="user-duration-help" /><span>min</span></span>
            <small id="user-duration-help">Ao alterar, o tempo é aplicado aos dias selecionados.</small>
          </label>
        </fieldset>

        {error && <p className="user-journey-error" role="alert">{error}</p>}
        <div className="user-journey-actions">
          {dirty && <button type="button" className="button-secondary" onClick={reset}>Descartar alterações</button>}
          <button type="submit" className="button-primary" disabled={!dirty}><Save size={17} aria-hidden="true" /> Salvar alterações</button>
        </div>
      </form>
      <form className="user-journey-form user-goals" onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const optional = (key: string) => fields.get(key) === "" ? undefined : Number(fields.get(key));
        const folder = driveFolder(driveAddress);
        if (driveAddress.trim() && !folder) { setGoalsError("Informe um link válido de pasta do Google Drive."); return; }
        const names = categories.map((item) => normalizeEssayText(item.label));
        if (names.some((item) => !item) || new Set(names).size !== names.length) { setGoalsError("As categorias precisam ter nomes distintos e preenchidos."); return; }
        setGoalsError("");
        update((current) => ({
          ...current,
          driveUrl: folder,
          targetScore: optional("overallScore"),
          targetUnit: "Pontos ENEM",
          essaySettings: {
            ...current.essaySettings,
            weekly: optional("essayWeekly"),
            monthly: optional("essayMonthly"),
            count: optional("essayCount"),
            target: optional("essayScore"),
            categories,
            competenceTargets: competencies.map((_, index) => optional(`competence:${index}`) ?? null),
          },
          examGoals: {
            mockCount: optional("mockCount"),
            areaScores: Object.fromEntries(examAreas.map((area) => [area, optional(`score:${area}`)]).filter(([, value]) => value !== undefined)),
            areaCorrect: Object.fromEntries(examAreas.map((area) => [area, optional(`correct:${area}`)]).filter(([, value]) => value !== undefined)),
          },
        }));
      }}>
        <div className="user-goals-heading"><span className="section-eyebrow">EVOLUÇÃO DA JORNADA</span><h2>Metas</h2><p>Seus objetivos alimentam os indicadores de redações e simulados.</p></div>
        <fieldset><legend><FileText size={17} aria-hidden="true" /> Redações</legend><div className="user-journey-fields">
          <label>Quantidade total de redações<input name="essayCount" type="number" min="0" defaultValue={data.essaySettings?.count ?? ""} /></label>
          <label>Redações por semana<input name="essayWeekly" type="number" min="0" max="100" defaultValue={data.essaySettings?.weekly ?? ""} /></label>
          <label>Redações por mês<input name="essayMonthly" type="number" min="0" max="1000" defaultValue={data.essaySettings?.monthly ?? ""} /></label>
          <label>Nota desejada na redação<input name="essayScore" type="number" min="0" max="1000" defaultValue={data.essaySettings?.target ?? ""} /></label>
        </div></fieldset>
        <fieldset><legend><Trophy size={17} aria-hidden="true" /> Simulados e ENEM</legend><div className="user-journey-fields">
          <label>Quantidade de simulados<input name="mockCount" type="number" min="0" defaultValue={data.examGoals?.mockCount ?? ""} /></label>
          <label>Nota geral no ENEM<input name="overallScore" type="number" min="0" max="1000" step="any" defaultValue={data.targetScore ?? ""} /></label>
        </div></fieldset>
        <fieldset><legend><Target size={17} aria-hidden="true" /> Metas por área</legend><div className="user-goals-areas">
          {examAreas.map((area) => <div className="user-goals-area" key={area}>
            <strong>{area}</strong>
            <label>Nota desejada<input name={`score:${area}`} type="number" min="0" max="1000" step="any" defaultValue={data.examGoals?.areaScores?.[area] ?? ""} /></label>
            <label>Acertos desejados (de 45)<input name={`correct:${area}`} type="number" min="0" max="45" defaultValue={data.examGoals?.areaCorrect?.[area] ?? ""} /></label>
          </div>)}
        </div></fieldset>
        <details><summary>Metas por competência da redação</summary><div className="user-journey-fields">
          {competencies.map((item, index) => <label key={item.title}>C{index + 1} · {item.title}<input name={`competence:${index}`} type="number" min="0" max="200" defaultValue={data.essaySettings?.competenceTargets?.[index] ?? ""} /></label>)}
        </div></details>
        <details><summary>Drive e categorias das redações</summary>
          <div className="user-goals-extra">
            <label>Pasta principal do Google Drive<input type="url" value={driveAddress} onChange={(event) => setDriveAddress(event.target.value)} placeholder="https://drive.google.com/drive/folders/…" /></label>
            <p>Categorias de diagnóstico</p>
            {categories.map((item) => <div className="user-goals-category" key={item.id}>
              <input aria-label={`Categoria ${item.label}`} value={item.label} onChange={(event) => setCategories((rows) => rows.map((row) => row.id === item.id ? { ...row, label: event.target.value } : row))} />
              <button type="button" className="button-secondary" onClick={() => setCategories((rows) => rows.filter((row) => row.id !== item.id))}>Remover</button>
            </div>)}
            <div className="user-goals-category"><input aria-label="Nova categoria" value={newCategory} onChange={(event) => setNewCategory(event.target.value)} /><button type="button" className="button-secondary" onClick={() => { if (newCategory.trim()) { setCategories((rows) => [...rows, { id: crypto.randomUUID(), label: newCategory.trim() }]); setNewCategory(""); } }}>Adicionar</button></div>
          </div>
        </details>
        {goalsError && <p className="user-journey-error" role="alert">{goalsError}</p>}
        <div className="user-journey-actions"><button className="button-primary" type="submit"><Save size={17} /> Salvar metas</button></div>
      </form>
      <JourneyProjection plan={plan} data={data} today={today} />
    </div>
  );
}
