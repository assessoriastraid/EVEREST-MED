import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
} from "recharts";
import type { StudyTopic, ErrorEntry, FiveStepSession } from "../types";
import type { QuestionEntry } from "../hooks/useStudyData";
import { PageHeader, Metric, ChartPanel, EmptyState } from "./ui/WorkspaceUI";
import { QuestionsTrackerModule } from "./QuestionsTrackerModule";
export const chartTooltip = {
  cursor: { fill: "#ee394e14", stroke: "#ee394e33" },
  contentStyle: {
    background: "#19191d",
    border: "1px solid #39393f",
    borderRadius: 10,
    color: "#f5f5f7",
    fontSize: 12,
  },
  labelStyle: { color: "#f5f5f7" },
};
const areas = [
  { area: "Geral", label: "Geral", short: "Geral" },
  { area: "Matemática", label: "Matemática", short: "Matemática" },
  {
    area: "Ciências da Natureza",
    label: "Ciências da Natureza",
    short: "Natureza",
  },
  { area: "Ciências Humanas", label: "Ciências Humanas", short: "Humanas" },
  { area: "Linguagens", label: "Linguagens", short: "Linguagens" },
  { area: "Inglês", label: "Inglês", short: "Inglês" },
  { area: "Redação", label: "Redação", short: "Redação" },
  {
    area: "Macetes & Estratégia",
    label: "Macetes & Estratégia",
    short: "Estratégia",
  },
];
export function AnalyticsView({
  topics,
  errorBank,
  fiveStepSessions,
  questionHistory,
  onUpdateQuestions,
}: {
  topics: StudyTopic[];
  errorBank: ErrorEntry[];
  fiveStepSessions: FiveStepSession[];
  questionHistory: QuestionEntry[];
  onUpdateQuestions: (entries: QuestionEntry[]) => void;
}) {
  const [view, setView] = useState<"overview" | "subjects" | "errors">(
    "overview",
  );
  const data = areas
    .map(({ area, label, short }) => {
      const items = topics.filter((t) => t.area === area);
      const mastered = items.filter(
        (t) =>
          fiveStepSessions.find((s) => s.topicId === t.id && !s.interrupted)
            ?.passedValidation,
      ).length;
      return {
        name: short,
        label,
        total: items.length,
        mastered,
        pending: items.length - mastered,
        percentage: items.length
          ? Math.round((mastered / items.length) * 100)
          : 0,
        errors: errorBank.filter((e) => e.area === area && !e.resolved).length,
      };
    })
    .filter((area) => area.total > 0 || area.errors > 0);
  const mastered = topics.filter(
    (t) =>
      fiveStepSessions.find((s) => s.topicId === t.id && !s.interrupted)
        ?.passedValidation,
  ).length;
  const mastery = topics.length
    ? Math.round((mastered / topics.length) * 100)
    : 0;
  const resolved = errorBank.filter((e) => e.resolved).length;
  const radarData = data.filter((d) => d.total > 0);
  return (
    <div className="screen-stack">
      <PageHeader
        title="Sua evolução"
        accent="em números"
        description="Acompanhe os conteúdos dominados, as questões e as sessões concluídas."
      />
      <section
        className="metrics-grid four workbench-light"
        aria-label="Resumo do desempenho"
      >
        <Metric
          label="Conteúdos dominados"
          value={`${mastery}%`}
          detail={`${mastered} de ${topics.length} assuntos`}
        />
        <Metric
          label="Sessões concluídas"
          value={fiveStepSessions.length}
          detail="sessões registradas"
        />
        <Metric
          label="Erros revisados"
          value={`${resolved}/${errorBank.length}`}
          detail="erros marcados como resolvidos"
        />
        <Metric
          label="Validações aprovadas"
          value={fiveStepSessions.filter((s) => s.passedValidation).length}
          detail="pelo menos 80% na validação"
        />
      </section>
      <div
        className="section-tabs"
        role="group"
        aria-label="Análises de desempenho"
      >
        {(
          [
            ["overview", "Visão geral"],
            ["subjects", "Conteúdos por área"],
            ["errors", "Erros por área"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={view === id}
            className={view === id ? "active" : ""}
            onClick={() => setView(id)}
          >
            {label}
          </button>
        ))}
      </div>
      {view === "overview" && (
        <div className="chart-grid">
          <ChartPanel
            title="Domínio por área"
            description="Percentual de conteúdos marcados como dominados."
          >
            {topics.length ? (
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ left: 0, right: 24, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid
                      stroke="#29292f"
                      horizontal={false}
                      strokeDasharray="3 3"
                    />
                    <XAxis
                      type="number"
                      domain={[0, 100]}
                      unit="%"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#9696a4", fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={82}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: "#c3c3cd", fontSize: 11 }}
                    />
                    <Tooltip
                      {...chartTooltip}
                      formatter={(v) => [`${v}%`, "Domínio"]}
                    />
                    <Bar
                      dataKey="percentage"
                      name="Domínio"
                      fill="#ee3c50"
                      radius={[0, 5, 5, 0]}
                      barSize={20}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="Adicione seus primeiros conteúdos">
                O gráfico aparece quando você cadastrar as matérias.
              </EmptyState>
            )}
          </ChartPanel>
          <ChartPanel
            title="Equilíbrio entre as áreas"
            description="Conteúdos dominados: de 0% no centro a 100% na borda."
          >
            {radarData.length >= 3 ? (
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <RadarChart
                    data={radarData}
                    outerRadius="62%"
                    margin={{ left: 20, right: 20, top: 20, bottom: 20 }}
                  >
                    <PolarGrid stroke="#33333b" />
                    <PolarAngleAxis
                      dataKey="name"
                      tick={{ fill: "#b7b7c4", fontSize: 11 }}
                    />
                    <PolarRadiusAxis
                      domain={[0, 100]}
                      tickCount={3}
                      tick={false}
                      axisLine={false}
                    />
                    <Radar
                      dataKey="percentage"
                      name="Domínio de conteúdos (%)"
                      stroke="#f1485c"
                      fill="#ed3544"
                      fillOpacity={0.28}
                      isAnimationActive={false}
                    />
                    <Tooltip
                      {...chartTooltip}
                      formatter={(v) => [`${v}%`, "Domínio"]}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState title="Ainda faltam áreas para comparar">
                Adicione conteúdos de pelo menos três áreas para ver o radar.
              </EmptyState>
            )}
          </ChartPanel>
        </div>
      )}
      {view === "subjects" && (
        <ChartPanel
          title="Conteúdos dominados e pendentes"
          description="Contagem dos assuntos cadastrados em cada área."
        >
          <div className="chart-frame tall">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={data}
                layout="vertical"
                margin={{ left: 0, right: 24, bottom: 10, top: 10 }}
              >
                <CartesianGrid stroke="#29292f" horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: "#9999a7" }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={82}
                  tick={{ fill: "#b7b7c4", fontSize: 11 }}
                />
                <Tooltip {...chartTooltip} />
                <Legend wrapperStyle={{ fontSize: 12, paddingTop: 14 }} />
                <Bar
                  dataKey="mastered"
                  name="Dominados"
                  stackId="a"
                  fill="#ed3544"
                  barSize={22}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="pending"
                  name="Pendentes"
                  stackId="a"
                  fill="#45454f"
                  barSize={22}
                  radius={[0, 4, 4, 0]}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="data-list">
            {data.map((d) => (
              <div key={d.name}>
                <span>{d.label}</span>
                <strong>
                  {d.mastered}/{d.total} dominados
                </strong>
              </div>
            ))}
          </div>
        </ChartPanel>
      )}
      {view === "errors" && (
        <ChartPanel
          title="O que precisa de revisão"
          description="Erros ainda pendentes, separados por área."
        >
          {errorBank.length ? (
            <div className="chart-frame">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <BarChart data={data} layout="vertical" margin={{ right: 24 }}>
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    tick={{ fill: "#9292a0" }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={82}
                    tick={{ fill: "#b7b7c4", fontSize: 11 }}
                  />
                  <Tooltip {...chartTooltip} />
                  <Bar
                    dataKey="errors"
                    name="Erros pendentes"
                    fill="#ed3544"
                    barSize={20}
                    radius={[0, 4, 4, 0]}
                    isAnimationActive={false}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState title="Nenhum erro registrado">
              Quando você adicionar um erro ao banco, ele aparece nesta análise.
            </EmptyState>
          )}
        </ChartPanel>
      )}
    </div>
  );
}
