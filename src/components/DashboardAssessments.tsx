import { useState } from "react";
import {
  CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import type { EssayRecord, StudyData } from "../hooks/useStudyData";
import type { EssayDraft } from "../types";
import { dateKey, displayDate, parseStudyDate } from "../utils/dates";
import { normalizeEssay } from "../utils/essays";
import { fromOrdinal, ordinal } from "../utils/journey";
import { ChartPanel } from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";

const tick = { fill: "#c5bfc4", fontSize: 12 };
const dateDomain = [(min: number) => min - 1, (max: number) => max + 1] as const;
const number = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const normalizeDay = (value: string) => ordinal(dateKey(parseStudyDate(value)));
type Grade = { day: number; score: number; name: string };

function Grades({ grades, unit, ceiling, target }: {
  grades: Grade[];
  unit?: string;
  ceiling?: number;
  target?: number;
}) {
  const latest = grades[grades.length - 1];
  return (
    <>
      <p className="dashboard-note">Último resultado · <strong>{number.format(latest.score)}{ceiling ? ` / ${ceiling}` : ""}</strong></p>
      <div className="dashboard-chart-frame dashboard-chart-small">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={grades} margin={{ top: 18, right: 16 }}>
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
            <Line dataKey="score" stroke="#ed1c2e" strokeWidth={2.5} dot={{ r: 4 }} isAnimationActive={false} />
            {target != null && (
              <ReferenceLine y={target} ifOverflow="extendDomain" stroke="#f0edf0" strokeDasharray="4 4"
                label={{ value: "Meta", fill: "#f0edf0", position: "insideTopRight" }} />
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}

export function EssayDashboard({ records, enabled, today }: {
  records: EssayRecord[];
  enabled: boolean;
  today: string;
}) {
  const [competence, setCompetence] = useState(-1);
  if (!enabled) {
    return (
      <ChartPanel title="Redação">
        <p className="dashboard-note">O módulo de Redação está desativado nesta jornada.</p>
      </ChartPanel>
    );
  }
  const grades = records.flatMap((raw) => {
    const row = normalizeEssay(raw);
    const day = normalizeDay(row.date);
    const legacyScore = (raw as unknown as EssayDraft).score;
    const score = competence === -1
      ? (row.scores?.reduce((total, value) => total + value, 0) ?? legacyScore)
      : row.scores?.[competence];
    return score != null && Number.isFinite(score) && day <= ordinal(today)
      ? [{ day, score, name: row.theme }]
      : [];
  }).sort((a, b) => a.day - b.day);
  return (
    <ChartPanel title="Redação" description="Evolução da nota total e das cinco competências.">
      <label className="dashboard-unit">
        Nota exibida
        <select value={competence} onChange={(event) => setCompetence(Number(event.target.value))}>
          <option value={-1}>Nota total</option>
          {Array.from({ length: 5 }, (_, index) => <option key={index} value={index}>Competência {index + 1}</option>)}
        </select>
      </label>
      {grades.length ? <Grades grades={grades} ceiling={competence === -1 ? 1000 : 200} /> : (
        <p className="dashboard-note">As notas aparecem após registrar uma correção com essa pontuação.</p>
      )}
    </ChartPanel>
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
    .filter((row) => row.day <= ordinal(today) && Number.isFinite(row.score));
  const units = [...new Set(records.map((item) => item.unit))];
  const unit = units.find((item) => item === chosenUnit) ?? units.find((item) => item === data.targetUnit) ?? units[0] ?? "";
  const grades = records.filter((item) => item.unit === unit).sort((a, b) => a.day - b.day);
  return (
    <ChartPanel title="Simulados" description={unit ? `Evolução das notas · ${unit}` : "Evolução das notas por avaliação."}>
      {units.length > 1 && (
        <label className="dashboard-unit">
          Unidade da nota
          <select value={unit} onChange={(event) => setUnit(event.target.value)}>
            {units.map((item) => <option key={item} value={item}>{item || "Sem unidade"}</option>)}
          </select>
        </label>
      )}
      {grades.length ? (
        <Grades grades={grades} unit={unit} target={unit === data.targetUnit ? data.targetScore : undefined} />
      ) : <p className="dashboard-note">Registre um simulado para acompanhar suas notas.</p>}
    </ChartPanel>
  );
}
