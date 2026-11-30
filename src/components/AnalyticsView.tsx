import { useState } from "react";
import { Activity, BookOpenCheck, Clock3, ListChecks, Target } from "lucide-react";
import {
  Bar, ComposedChart, CartesianGrid, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { curriculum, indicators, questionSeries } from "../utils/journey";
import { masteryEvidence } from "../utils/retention";
import { JourneyReport } from "./JourneyReport";
import { ChartPanel, PageHeader } from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";
import "./dashboard.css";

const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });
const format = (value: number) => number.format(value);
const dateLabel = (day: string) => displayDate(day, { day: "2-digit", month: "2-digit" });
const periods = [14, 30, 90] as const;

type BarRow = { label: string; value: number; detail: string };

function ComparisonBars({ rows, max }: { rows: BarRow[]; max: number }) {
  return (
    <ul className="dashboard-bars">
      {rows.map(({ label, value, detail }) => (
        <li key={label}>
          <div><span>{label}</span><strong>{detail}</strong></div>
          <meter min={0} max={Math.max(1, max)} value={value} aria-label={label} aria-valuetext={detail} />
        </li>
      ))}
    </ul>
  );
}

function LegendKey({ variant, children }: {
  variant: "primary" | "secondary" | "line";
  children: string;
}) {
  return <span><i data-legend={variant} aria-hidden="true" />{children}</span>;
}

export function AnalyticsView({ data, objective }: { data: StudyData; objective: string }) {
  const [period, setPeriod] = useState<(typeof periods)[number]>(30);
  const [allSubjects, setAllSubjects] = useState(false);
  const today = dateKey();
  const series = questionSeries(data, today, period);
  const answered = series.reduce((sum, row) => sum + row.count, 0);
  const correct = series.reduce((sum, row) => sum + row.correct, 0);
  const omitted = series.reduce((sum, row) => sum + row.omitted, 0);
  const metrics = indicators(data, today);
  const evidence = masteryEvidence(data);
  const bySubject = new Map<string, { name: string; total: number; mastered: number }>();
  for (const item of curriculum(data)) {
    const key = item.subjectName.trim().normalize("NFC").toLocaleLowerCase("pt-BR");
    const subject = bySubject.get(key) ?? { name: item.subjectName, total: 0, mastered: 0 };
    subject.total++;
    if (item.id && evidence.get(item.id)) subject.mastered++;
    bySubject.set(key, subject);
  }
  const subjects = Array.from(bySubject.values()).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const errorsByArea = new Map<string, { resolved: number; open: number }>();
  for (const error of data.errorBank) {
    const row = errorsByArea.get(error.area) ?? { resolved: 0, open: 0 };
    row[error.resolved ? "resolved" : "open"]++;
    errorsByArea.set(error.area, row);
  }
  const errors = Array.from(errorsByArea.entries()).sort(([, a], [, b]) =>
    b.open - a.open || b.resolved - a.resolved,
  );
  const maxErrors = Math.max(1, ...errors.map(([, row]) => row.resolved + row.open));
  const availableHours = metrics.time ? metrics.time.minutes / 60 : null;
  const weeklyTarget = metrics.rda === null ? null : Math.ceil(metrics.rda);
  const indices = [
    { label: "IPC · Preparação competitiva", value: metrics.ipc, reference: 200, unit: " pontos" },
    { label: "IVT · Viabilidade temporal", value: metrics.ivt, reference: 100, unit: "%" },
    { label: "IDV · Desempenho validado", value: metrics.idv, reference: 100, unit: "%" },
  ];

  return (
    <div className="dashboard-board screen-stack">
      <PageHeader
        eyebrow={`EVERESTY · ${objective}`}
        title="Dashboard"
        accent="geral"
        description="Acompanhe sua prática, seu domínio e seu ritmo de estudo."
      />

      <section className="chart-panel dashboard-practice">
        <header className="dashboard-panel-header">
          <div>
            <h2><Activity size={20} aria-hidden="true" /> Evolução das questões</h2>
            <p>Volume respondido e taxa de acerto no período.</p>
          </div>
          <div className="dashboard-period" role="group" aria-label="Período das questões">
            {periods.map((days) => (
              <button type="button" key={days} aria-pressed={period === days} onClick={() => setPeriod(days)}>
                {days} dias
              </button>
            ))}
          </div>
        </header>
        <div className="dashboard-chart-caption">
          <strong>{format(answered)} <small>respondidas</small></strong>
          <div className="dashboard-legend">
            <LegendKey variant="primary">Respondidas</LegendKey>
            <LegendKey variant="line">Acerto (%)</LegendKey>
            {omitted > 0 && <span>{format(omitted)} em branco</span>}
          </div>
        </div>
        <div className="dashboard-chart-frame">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <ComposedChart data={series} margin={{ top: 10, left: 0, right: 0, bottom: 0 }}>
              <CartesianGrid stroke="#fff2" strokeDasharray="3 5" vertical={false} />
              <XAxis dataKey="date" tickFormatter={dateLabel} minTickGap={24} tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
              <YAxis yAxisId="count" width={36} allowDecimals={false} domain={[0, (max: number) => Math.max(4, max)]} tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
              <YAxis yAxisId="percent" orientation="right" width={44} domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} unit="%" tickLine={false} axisLine={false} tick={{ fill: "#c5bfc4", fontSize: 12 }} />
              <Tooltip
                {...chartTooltip}
                labelFormatter={(day, payload) => {
                  const end = payload[0]?.payload?.end;
                  return end && end !== day ? `${dateLabel(String(day))} a ${dateLabel(end)}` : displayDate(String(day));
                }}
                formatter={(value, name) => [name === "Acerto" ? `${format(Number(value))}%` : format(Number(value)), name]}
              />
              <Bar yAxisId="count" dataKey="count" name="Respondidas" fill="#ed1c2e" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              <Line yAxisId="percent" dataKey="accuracy" name="Acerto" stroke="#fff" strokeWidth={2.5} dot={{ r: 3, fill: "#fff", strokeWidth: 0 }} isAnimationActive={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <p className="dashboard-note">
          {answered ? `${format(100 * correct / answered)}% de acerto entre as questões respondidas no período.` : "Nenhuma questão respondida neste período."}
        </p>
      </section>

      <div className="dashboard-grid">
        <ChartPanel title="Domínio por matéria" description="Conteúdos com validação vigente em cada matéria.">
          {subjects.length ? (
            <>
              <div className="dashboard-chart-caption">
                <strong>{format(metrics.mastered)} / {format(metrics.total)} <small>dominados</small></strong>
                <div className="dashboard-legend">
                  <LegendKey variant="primary">Dominados</LegendKey>
                  <LegendKey variant="secondary">Pendentes</LegendKey>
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
        </ChartPanel>

        <ChartPanel title="Ritmo da jornada" description="Tempo disponível e carga de estudo até a data-alvo.">
          <ComparisonBars max={Math.max(availableHours ?? 0, metrics.estimate ?? 0)} rows={[
            { label: "Horas disponíveis", value: availableHours ?? 0, detail: availableHours === null ? "Prazo em aberto" : `${format(availableHours)} h` },
            { label: "MA · Carga estimada", value: metrics.estimate ?? 0, detail: metrics.estimate === null ? "Aguardando conteúdos" : `${format(metrics.estimate)} h` },
          ]} />
          <p className="dashboard-note dashboard-callout">
            <Clock3 size={16} aria-hidden="true" />
            {metrics.balance === null ? "Defina o prazo e os conteúdos para estimar sua margem." : `${metrics.balance < 0 ? "Déficit estimado" : "Margem estimada"} de ${format(Math.abs(metrics.balance))} h. ${metrics.observed ? "Estimativa baseada em ciclos registrados." : "Estimativa preliminar."}`}
          </p>
          <div className="dashboard-subchart">
            <h3><Target size={17} aria-hidden="true" /> RDA · Meta semanal</h3>
            <ComparisonBars max={Math.max(metrics.realized, weeklyTarget ?? 0)} rows={[
              { label: "Primeiras validações nos últimos 7 dias", value: metrics.realized, detail: format(metrics.realized) },
              { label: "Conteúdos a dominar por semana", value: weeklyTarget ?? 0, detail: weeklyTarget === null ? "Aguardando planejamento" : format(weeklyTarget) },
            ]} />
          </div>
        </ChartPanel>
      </div>

      <div className="dashboard-grid">
        <ChartPanel title="Erros por área" description="Pendências e resoluções na mesma escala.">
          {errors.length ? (
            <>
              <div className="dashboard-legend">
                <LegendKey variant="primary">Pendentes</LegendKey>
                <LegendKey variant="line">Resolvidos</LegendKey>
              </div>
              <ul className="dashboard-bars dashboard-error-bars">
                {errors.map(([area, row]) => (
                  <li key={area}>
                    <div><span>{area}</span><strong>{row.open} pend. · {row.resolved} res.</strong></div>
                    <div className="dashboard-stacked-bar" aria-hidden="true">
                      <span style={{ width: `${100 * row.open / maxErrors}%` }} />
                      <span style={{ width: `${100 * row.resolved / maxErrors}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : <p className="dashboard-note dashboard-callout"><ListChecks size={16} aria-hidden="true" /> Nenhum erro registrado no banco.</p>}
        </ChartPanel>

        <ChartPanel title="Indicadores de preparação" description="Cada barra usa a referência do próprio indicador.">
          <ComparisonBars max={100} rows={indices.map(({ label, value, reference, unit }) => ({
            label,
            value: Math.min(100, 100 * (value ?? 0) / reference),
            detail: value === null ? "Aguardando dados" : `${format(value)}${unit}`,
          }))} />
          <p className="dashboard-note dashboard-callout"><BookOpenCheck size={16} aria-hidden="true" /> IPC tem escala de 200 pontos. No IVT e no IDV, 100% marca a referência.</p>
        </ChartPanel>
      </div>

      <JourneyReport data={data} />
    </div>
  );
}
