import { useState } from "react";
import { Activity, Layers3, Target } from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { moduleEnabled, type LearningGoalConfig } from "../utils/learningGoals";
import { dateKey, displayDate } from "../utils/dates";
import { curriculum, fromOrdinal, indicators, ordinal, questionSeries } from "../utils/journey";
import { masteryEvidence } from "../utils/retention";
import { MethodDashboard } from "./MethodDashboard";
import { EssayDashboard, MockDashboard } from "./AssessmentCharts";
import { GoalRadar } from "./GoalRadar";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { ChartPanel, PageHeader } from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";
import { ChartPeriodPicker, type ChartPeriod } from "./ui/ChartPeriodPicker";
import { DateFilterField } from "./ui/DateFilterField";
import { AnalyticsDateFields, AnalyticsPeriodPicker, useAnalyticsPeriod } from "./ui/AnalyticsPeriod";

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const format = (value: number) => number.format(value);
const dateLabel = (day: string) => displayDate(day, { day: "2-digit", month: "2-digit" });

type BarRow = { label: string; value: number; detail: string };

function ComparisonBars({ rows, max }: { rows: BarRow[]; max: number }) {
  return (
    <ChartReveal mountOnEnter={false}>{() => <ul className="dashboard-bars">
      {rows.map(({ label, value, detail }) => (
        <li key={label}>
          <div><span>{label}</span><strong>{detail}</strong></div>
          <div className="dashboard-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={Math.max(1, max)} aria-valuenow={Math.min(Math.max(0, value), Math.max(1, max))} aria-valuetext={detail}>
            <span style={{ width: `${Math.min(100, 100 * value / Math.max(1, max))}%` }} />
          </div>
        </li>
      ))}
    </ul>}</ChartReveal>
  );
}

function LegendKey({ variant, children }: {
  variant: "primary" | "secondary" | "line";
  children: string;
}) {
  return <span><i data-legend={variant} aria-hidden="true" />{children}</span>;
}

export function AnalyticsView({ data, objective, config }: {
  data: StudyData;
  objective: string;
  config: LearningGoalConfig;
}) {
  const [period, setPeriod] = useState<ChartPeriod>(30);
  const [customFrom, setCustomFrom] = useState(fromOrdinal(ordinal(dateKey()) - 29));
  const [customTo, setCustomTo] = useState(dateKey());
  const [allSubjects, setAllSubjects] = useState(false);
  const today = dateKey();
  const pillarPeriod = useAnalyticsPeriod(today);
  const series = questionSeries(data, period === "dates" ? customTo || today : today,
    period === "dates" ? Math.max(1, ordinal(customTo || today) - ordinal(customFrom || customTo || today) + 1) : period);
  const answered = series.reduce((sum, row) => sum + row.count, 0);
  const correct = series.reduce((sum, row) => sum + row.correct, 0);
  const omitted = series.reduce((sum, row) => sum + row.omitted, 0);
  const evidence = masteryEvidence(data, pillarPeriod.range);
  const overallEvidence = masteryEvidence(data);
  const items = curriculum(data);
  const bySubject = new Map<string, { name: string; total: number; mastered: number }>();
  for (const item of items) {
    const key = item.subjectName.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
    const subject = bySubject.get(key) ?? { name: item.subjectName, total: 0, mastered: 0 };
    subject.total++;
    if (item.id && evidence.get(item.id)) subject.mastered++;
    bySubject.set(key, subject);
  }
  const subjects = Array.from(bySubject.values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const mastered = subjects.reduce((sum, subject) => sum + subject.mastered, 0);
  const total = subjects.reduce((sum, subject) => sum + subject.total, 0);
  const overallMastered = items.reduce((sum, item) => sum + (item.id && overallEvidence.get(item.id) ? 1 : 0), 0);
  const { rda, realized } = indicators(data, today);
  const weeklyTarget = rda === null ? null : Math.ceil(rda);

  return (
    <div className="dashboard-board screen-stack">
      <PageHeader
        eyebrow={`EVERESTY · ${objective}`}
        title="Análises"
        accent="da jornada"
        description="Compare resultados, prática e domínio dos conteúdos ao longo da jornada."
      />

      {(moduleEnabled(config, "mocks") || moduleEnabled(config, "evaluations") || moduleEnabled(config, "essays") || moduleEnabled(config, "method")) && <GoalRadar data={data} config={config} />}
      {moduleEnabled(config, "method") && <GoalRadar data={data} config={config} scope="subjects" />}
      {moduleEnabled(config, "mocks") && <MockDashboard data={data} today={today} />}
      {moduleEnabled(config, "essays") && <EssayDashboard data={data} today={today} />}

      {moduleEnabled(config, "questions") && <section className="chart-panel dashboard-practice">
        <header className="dashboard-panel-header">
          <div>
            <h2><Activity size={20} aria-hidden="true" /> Questões</h2>
            <p>Volume respondido e taxa de acerto no período.</p>
          </div>
          <ChartPeriodPicker value={period} onChange={setPeriod} label="Período das questões" />
        </header>
        {period === "dates" && <div className="dashboard-custom-dates">
          <DateFilterField label="Data inicial" max={customTo || undefined} value={customFrom} onChange={setCustomFrom} />
          <DateFilterField label="Data final" min={customFrom || undefined} value={customTo} onChange={setCustomTo} />
        </div>}
        <div className="dashboard-chart-caption">
          <strong><AnimatedValue value={format(answered)} /> <small>respondidas</small></strong>
          <div className="dashboard-legend">
            <LegendKey variant="primary">Respondidas</LegendKey>
            <LegendKey variant="line">Acerto (%)</LegendKey>
            {omitted > 0 && <span><AnimatedValue value={format(omitted)} /> em branco</span>}
          </div>
        </div>
        <div className="dashboard-practice-plots">
          <div className="dashboard-practice-plot">
            <div className="dashboard-practice-plot-heading"><span>Volume respondido</span><strong>{format(answered)} questões</strong></div>
            <ChartReveal className="dashboard-chart-frame">{(animate) =>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <BarChart data={series} margin={{ top: 12, left: 0, right: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="dashboard-question-bars" x1="0" x2="0" y1="1" y2="0"><stop offset="0%" stopColor="#211016" /><stop offset="30%" stopColor="#6b0d1d" /><stop offset="66%" stopColor="#bb132a" /><stop offset="100%" stopColor="#ed1c2e" /></linearGradient>
              </defs>
              <CartesianGrid stroke="#ffffff46" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={24} tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
              <YAxis width={36} allowDecimals={false} domain={[0, (max: number) => Math.max(4, max)]} tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
              <Tooltip
                {...chartTooltip}
                labelFormatter={(day, payload) => {
                  const end = payload[0]?.payload?.end;
                  return end && end !== day ? `${dateLabel(String(day))} a ${dateLabel(end)}` : displayDate(String(day));
                }}
                formatter={(value, name) => [format(Number(value)), name]}
              />
              <Bar dataKey="count" name="Respondidas" fill="url(#dashboard-question-bars)" radius={[7, 7, 2, 2]} maxBarSize={38} isAnimationActive={animate} animationDuration={950} animationEasing="ease-out" />
            </BarChart>
          </ResponsiveContainer>
        }</ChartReveal>
          </div>
          <div className="dashboard-practice-plot">
            <div className="dashboard-practice-plot-heading"><span>Taxa de acerto</span><strong>{answered ? `${format(100 * correct / answered)}%` : "—"}</strong></div>
            <ChartReveal className="dashboard-chart-frame">{(animate) =>
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <AreaChart data={series} margin={{ top: 12, left: 0, right: 8, bottom: 0 }}>
                  <defs><linearGradient id="dashboard-accuracy-fill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#f52b47" stopOpacity={.33} /><stop offset="55%" stopColor="#c91834" stopOpacity={.15} /><stop offset="100%" stopColor="#211016" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid stroke="#ffffff46" strokeDasharray="3 5" vertical={false} />
                  <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={24} tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
                  <YAxis width={36} domain={[0, 100]} ticks={[0, 50, 100]} unit="%" tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
                  <Tooltip {...chartTooltip} labelFormatter={(day) => displayDate(String(day))} formatter={(value) => [`${format(Number(value))}%`, "Acerto"]} />
                  <Area type="monotone" connectNulls dataKey="accuracy" name="Acerto" stroke="#fa3550" strokeWidth={3} fill="url(#dashboard-accuracy-fill)" dot={{ r: 3, fill: "#fa3550", stroke: "#171217", strokeWidth: 1 }} activeDot={{ r: 6, fill: "#fa3550", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={1250} animationEasing="ease-out" />
                </AreaChart>
              </ResponsiveContainer>
            }</ChartReveal>
          </div>
        </div>
        <p className="dashboard-note">
          {answered ? `${format(100 * correct / answered)}% de acerto entre as questões respondidas no período.` : "Nenhuma questão respondida neste período."}
        </p>
      </section>}

      {moduleEnabled(config, "method") && <MethodDashboard data={data} />}

      {moduleEnabled(config, "pillars") && <ChartPanel title={<><Layers3 size={22} aria-hidden="true" /> Pilares</>} description="Conteúdos validados por matéria no período selecionado." action={<AnalyticsPeriodPicker state={pillarPeriod} label="Período dos pilares" />}>
        <AnalyticsDateFields state={pillarPeriod} />
        {subjects.length ? (
          <>
            <div className="dashboard-chart-caption">
              <strong><AnimatedValue value={`${format(mastered)} / ${format(total)}`} /> <small>validados no período</small></strong>
              <div className="dashboard-legend">
                <LegendKey variant="primary">Validados</LegendKey>
                <LegendKey variant="secondary">Sem validação no período</LegendKey>
              </div>
            </div>
            <ComparisonBars max={100} rows={subjects.slice(0, allSubjects ? undefined : 6).map((subject) => ({
              label: subject.name,
              value: 100 * subject.mastered / subject.total,
              detail: `${format(subject.mastered)} de ${format(subject.total)}`,
            }))} />
            {subjects.length > 6 && (
              <button type="button" className="dashboard-action" aria-expanded={allSubjects} onClick={() => setAllSubjects(!allSubjects)}>
                {allSubjects ? "Mostrar menos" : `Ver todas as ${subjects.length} matérias`}
              </button>
            )}
          </>
        ) : <p className="dashboard-note">Cadastre conteúdos em Pilares para acompanhar seu domínio.</p>}
      </ChartPanel>}
      {moduleEnabled(config, "pillars") && total > 0 && <ChartPanel title={<><Target size={22} aria-hidden="true" /> Meta semanal de domínio</>} description="Compare as primeiras validações dos últimos 7 dias com o ritmo necessário para chegar à meta.">
        <div className="dashboard-weekly-summary">
          <div><span>Validados nos últimos 7 dias</span><strong><AnimatedValue value={weeklyTarget === null ? format(realized) : `${format(realized)} / ${format(weeklyTarget)}`} /></strong><small>do ritmo semanal necessário</small><div className="dashboard-meter" role="meter" aria-label="Validados nos últimos 7 dias" aria-valuemin={0} aria-valuemax={Math.max(1, weeklyTarget ?? realized)} aria-valuenow={Math.min(realized, Math.max(1, weeklyTarget ?? realized))}><span style={{ width: `${Math.min(100, 100 * realized / Math.max(1, weeklyTarget ?? realized))}%` }} /></div></div>
          <div><span>Meta por semana</span><strong><AnimatedValue value={weeklyTarget === null ? "—" : format(weeklyTarget)} /><small> / semana</small></strong><small>{format(Math.max(0, total - overallMastered))} conteúdos ainda pendentes</small><div className="dashboard-meter" role="meter" aria-label="Meta por semana" aria-valuemin={0} aria-valuemax={Math.max(1, weeklyTarget ?? 0)} aria-valuenow={weeklyTarget ?? 0}><span style={{ width: weeklyTarget === null ? "0%" : "100%" }} /></div></div>
        </div>
        {weeklyTarget !== null && <p className="dashboard-note">{realized >= weeklyTarget ? "Meta semanal alcançada." : `Faltam ${format(weeklyTarget - realized)} validações para alcançar o ritmo semanal.`}</p>}
      </ChartPanel>}
    </div>
  );
}
