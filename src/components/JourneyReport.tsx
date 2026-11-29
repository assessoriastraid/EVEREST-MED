import { indicators } from "../utils/journey";
import { useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine,
} from "recharts";
import { dateKey } from "../utils/dates";
export function JourneyReport({ data }: { data: StudyData }) {
  const [from, setFrom] = useState(""),
    [to, setTo] = useState(dateKey()),
    [subject, setSubject] = useState(""),
    [pillar, setPillar] = useState(""),
    [complexity, setComplexity] = useState(""),
    [topic, setTopic] = useState(""),
    [unit, setUnit] = useState(data.targetUnit ?? ""),
    [message, setMessage] = useState("");
  const inPeriod = (date: string) =>
    (!from || date >= from) && (!to || date <= to);
  const scoped = data.topics.filter(
    (t) =>
      (!subject || t.subjectName === subject) &&
      (!pillar || t.level === Number(pillar)) &&
      (!complexity ||
        (t.complexity ?? Math.min(10, t.level)) === Number(complexity)) &&
      (!topic || t.id === topic),
  );
  const ids = new Set(scoped.map((t) => t.id));
  const matches = (id?: string) =>
    (!subject && !pillar && !complexity && !topic) || ids.has(id ?? "");
  const reviews = (data.reviewLog ?? []).filter(
    (r) => inPeriod(r.date) && matches(r.topicId),
  );
  const checked = reviews.filter(
    (r) => r.outcome === "retained" || r.outcome === "revalidate",
  );
  const sessions = data.fiveStepSessions.filter(
    (s) => inPeriod(s.date) && matches(s.topicId),
  );
  const seconds = sessions.reduce((n, s) => n + (s.elapsedSeconds ?? 0), 0),
    observed = sessions.some((s) => s.elapsedSeconds !== undefined);
  const assessments = (data.assessments ?? [])
    .filter((a) => inPeriod(a.date) && a.unit === unit)
    .sort((a, b) => a.date.localeCompare(b.date));
  const metrics = indicators(data);
  const rows = [
    ["Ciclos registrados", sessions.length],
    ["Revisões registradas", reviews.length],
    ["Verificações de retenção", checked.length],
    [
      "Retenção confirmada",
      checked.filter((r) => r.outcome === "retained").length,
    ],
    [
      "Revalidação indicada",
      checked.filter((r) => r.outcome === "revalidate").length,
    ],
    [
      "Retenção nas verificações",
      checked.length
        ? Math.round(
            (100 * checked.filter((r) => r.outcome === "retained").length) /
              checked.length,
          ) + "%"
        : "Sem verificação",
    ],
    ["Aprovados", sessions.filter((s) => s.passedValidation).length],
    [
      "Reprovados",
      sessions.filter((s) => !s.passedValidation && !s.interrupted).length,
    ],
    ["Interrompidos", sessions.filter((s) => s.interrupted).length],
    [
      "Horas cronometradas",
      observed
        ? (seconds / 3600).toLocaleString("pt-BR", { maximumFractionDigits: 2 })
        : "Sem medição",
    ],
  ];
  const report = [
    "EVERWESTY",
    from + " até " + to,
    subject || "Todas as matérias",
    ...rows.map(([k, v]) => k + ": " + v),
    ...assessments.map(
      (a) => a.date + " · " + a.name + " · " + a.score + " " + a.unit,
    ),
  ].join("\n");
  return (
    <section className="v1-panel">
      <h2>Relatório da jornada</h2>
      <p>
        {metrics.observed
          ? "Estimativa baseada nas tentativas registradas."
          : "Estimativa preliminar de carga. Os parâmetros podem ser ajustados."}
      </p>
      {metrics.balance !== null && (
        <p>
          {metrics.balance < 0 ? "Déficit estimado" : "Margem temporal"} ·{" "}
          {Math.abs(metrics.balance).toFixed(1)} h
          {metrics.balance < 0
            ? " · Ajuste dias, minutos, prazo ou escopo no planejamento."
            : ""}
        </p>
      )}
      <p>
        Validados pela primeira vez nos últimos sete dias · {metrics.realized}
      </p>
      <div className="journey-numbers">
        <label>
          De
          <input
            type="date"
            max={to}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          Até
          <input
            type="date"
            min={from}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <label>
          Matéria dos ciclos
          <select
            value={subject}
            onChange={(e) => {
              setSubject(e.target.value);
              setTopic("");
              setPillar("");
            }}
          >
            <option value="">Todas</option>
            {[...new Set(data.topics.map((t) => t.subjectName))].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="journey-numbers">
        <label>
          Pilar dos ciclos e revisões
          <select
            value={pillar}
            onChange={(e) => {
              setPillar(e.target.value);
              setTopic("");
            }}
          >
            <option value="">Todos</option>
            {[
              ...new Set(
                data.topics
                  .filter((t) => !subject || t.subjectName === subject)
                  .map((t) => t.level),
              ),
            ]
              .sort((a, b) => a - b)
              .map((p) => (
                <option key={p}>{p}</option>
              ))}
          </select>
        </label>
        <label>
          Complexidade
          <select
            value={complexity}
            onChange={(e) => {
              setComplexity(e.target.value);
              setTopic("");
            }}
          >
            <option value="">Todas</option>
            {Array.from({ length: 10 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
        <label>
          Subpilar
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">Todos</option>
            {data.topics
              .filter(
                (t) =>
                  (!subject || subject === t.subjectName) &&
                  (!pillar || t.level === Number(pillar)) &&
                  (!complexity ||
                    (t.complexity ?? Math.min(10, t.level)) ===
                      Number(complexity)),
              )
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
          </select>
        </label>
      </div>
      <div className="journey-numbers">
        {rows.map(([k, v]) => (
          <div key={k}>
            {k}
            <strong>{v}</strong>
          </div>
        ))}
      </div>
      <label>
        Unidade das avaliações
        <select value={unit} onChange={(e) => setUnit(e.target.value)}>
          <option value="">Selecione</option>
          {[...new Set(data.assessments?.map((a) => a.unit))].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      {assessments.length ? (
        <div style={{ height: 250 }}>
          <ResponsiveContainer>
            <LineChart data={assessments}>
              <CartesianGrid stroke="#494247" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line dataKey="score" name={unit} stroke="#ed3550" />
              {unit === data.targetUnit && data.targetScore && (
                <ReferenceLine
                  y={data.targetScore}
                  ifOverflow="extendDomain"
                  label="Meta"
                  stroke="#ddd"
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p>Sem avaliações nesta unidade e período.</p>
      )}
      <button
        onClick={() =>
          navigator.clipboard.writeText(report).then(
            () => setMessage("Relatório copiado."),
            () => setMessage(report),
          )
        }
      >
        Copiar relatório
      </button>
      <pre role="status">{message}</pre>
    </section>
  );
}
