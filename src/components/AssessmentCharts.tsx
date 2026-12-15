import { useState } from "react";
import { FilePenLine, ScrollText } from "lucide-react";
import {
  Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate, parseStudyDate } from "../utils/dates";
import { fromOrdinal, ordinal } from "../utils/journey";
import { ChartPanel } from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";
import { essayLabel, essayPerformance, essayTotal } from "../utils/essays";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import "./dashboard.css";

const tick = { fill: "#c5bfc4", fontSize: 12 };
const dateDomain = [(min: number) => min - 1, (max: number) => max + 1] as const;
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const normalizeDay = (value: string) => ordinal(dateKey(parseStudyDate(value)));
type Grade = { day: number; score: number; name: string };

function Grades({ grades, unit, ceiling, target, gradientId }: {
  grades: Grade[];
  unit?: string;
  ceiling?: number;
  target?: number;
  gradientId: string;
}) {
  const latest = grades[grades.length - 1];
  return (
    <>
      <p className="dashboard-note">Último resultado · <strong><AnimatedValue value={`${number.format(latest.score)}${ceiling ? ` / ${ceiling}` : ""}`} /></strong></p>
      <ChartReveal className="dashboard-chart-frame dashboard-chart-small">{(animate) =>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={grades} margin={{ top: 18, right: 16 }}>
            <defs><linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#ff2945" stopOpacity={0.86} /><stop offset="58%" stopColor="#ba0a29" stopOpacity={0.38} /><stop offset="100%" stopColor="#560716" stopOpacity={0.04} /></linearGradient></defs>
            <CartesianGrid stroke="#fff2" strokeDasharray="3 5" vertical={false} />
            <XAxis
              dataKey="day" type="number" domain={dateDomain} tick={tick} minTickGap={18} allowDecimals={false}
              tickFormatter={(day: number) => displayDate(fromOrdinal(day), { day: "2-digit", month: "2-digit" })}
            />
            <YAxis width={46} domain={[0, ceiling ?? "auto"]} tick={tick} />
            <Tooltip
              {...chartTooltip}
              labelFormatter={(day, payload) => {
                if (typeof day !== "number") return "";
                const date = displayDate(fromOrdinal(day));
                return payload[0]?.payload?.name ? `${payload[0].payload.name} · ${date}` : date;
              }}
              formatter={(score) => [number.format(Number(score)), unit || "Nota"]}
            />
            <Area dataKey="score" type="monotone" stroke="#ff2845" strokeWidth={3} fill={`url(#${gradientId})`} dot={{ r: 4, fill: "#ff2845", stroke: "#fff", strokeWidth: 1 }} activeDot={{ r: 6, fill: "#ff2845", stroke: "#fff", strokeWidth: 2 }} isAnimationActive={animate} animationDuration={1100} animationEasing="ease-out" />
            {target != null && (
              <ReferenceLine y={target} ifOverflow="extendDomain" stroke="#f0edf0" strokeDasharray="4 4"
                label={{ value: "Meta", fill: "#f0edf0", position: "insideTopRight" }} />
            )}
          </AreaChart>
        </ResponsiveContainer>
      }</ChartReveal>
    </>
  );
}

export function MockDashboard({ data, today }: { data: StudyData; today: string }) {
  const [chosenUnit, setUnit] = useState<string>();
  const assessments = (data.assessments ?? [])
    .filter((row) => !/^redaç(?:ão|ões)$/i.test(row.type?.trim() ?? ""));
  const recordedIds = new Set(assessments.map((row) => row.id));
  const legacy = data.mockTests.filter((row) => !recordedIds.has(row.id)).map((row) => ({
    date: row.date,
    name: row.title,
    unit: "Acertos de 180",
    score: row.correctLinguagens + row.correctHumanas + row.correctNatureza + row.correctMatematica,
  }));
  const records = [...assessments, ...legacy]
    .map((row) => ({ ...row, day: normalizeDay(row.date) }))
    .filter((row) => row.day <= ordinal(today) && Number.isFinite(row.score) && row.score > 0);
  const units = [...new Set(records.map((item) => item.unit))];
  const unit = units.find((item) => item === chosenUnit) ?? units.find((item) => item === data.targetUnit) ?? units[0] ?? "";
  const grades = records.filter((item) => item.unit === unit).sort((a, b) => a.day - b.day);
  return (
    <ChartPanel title={<><ScrollText size={22} aria-hidden="true" /> Simulados</>} description={unit ? `Evolução das notas · ${unit}` : "Evolução das notas por avaliação."}>
      {units.length > 1 && (
        <label className="dashboard-unit">
          Unidade da nota
          <select value={unit} onChange={(event) => setUnit(event.target.value)}>
            {units.map((item) => <option key={item} value={item}>{item || "Sem unidade"}</option>)}
          </select>
        </label>
      )}
      {grades.length ? (
        <Grades grades={grades} unit={unit} target={unit === data.targetUnit ? data.targetScore : undefined} gradientId="mock-grade-fill" />
      ) : <p className="dashboard-note">Registre um simulado para acompanhar suas notas.</p>}
    </ChartPanel>
  );
}

export function EssayDashboard({ data, today }: { data: StudyData; today: string }) {
  if (!data.essayModuleEnabled) return null;
  const performance = essayPerformance(data, today);
  const grades = performance.records.flatMap((row) => {
    const score = essayTotal(row);
    return score != null && row.date ? [{ day: normalizeDay(row.date), score, name: `${essayLabel(row)} · ${row.theme}` }] : [];
  });
  return <ChartPanel title={<><FilePenLine size={22} aria-hidden="true" /> Redações</>} description={`${performance.corrected} corrigidas · ${performance.pending} pendentes`}>
    {grades.length ? <Grades grades={grades} ceiling={1000} target={performance.target} gradientId="essay-grade-fill" /> : <p className="dashboard-note">Aguardando correções.</p>}
  </ChartPanel>;
}
