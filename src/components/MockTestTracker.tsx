import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import type { MockTest } from "../types";
import {
  PageHeader,
  Metric,
  ChartPanel,
  EmptyState,
  Modal,
} from "./ui/WorkspaceUI";
import { dateKey, displayDate, parseStudyDate } from "../utils/dates";
import { chartTooltip } from "./AnalyticsView";
const fields = [
  { key: "correctLinguagens", label: "Linguagens" },
  { key: "correctHumanas", label: "Humanas" },
  { key: "correctNatureza", label: "Natureza" },
  { key: "correctMatematica", label: "Matemática" },
] as const;
const total = (m: MockTest | Omit<MockTest, "id">) =>
  fields.reduce((n, f) => n + Number(m[f.key] || 0), 0);
export function MockTestTracker({
  mockTests,
  onAddMockTest,
  onDeleteMockTest,
}: {
  mockTests: MockTest[];
  onAddMockTest: (m: Omit<MockTest, "id">) => void;
  onDeleteMockTest: (id: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const fresh = () => ({
    title: "",
    date: dateKey(),
    correctLinguagens: 0,
    correctHumanas: 0,
    correctNatureza: 0,
    correctMatematica: 0,
    essayScore: 0,
  });
  const [form, setForm] = useState(fresh);
  const [error, setError] = useState("");
  const sorted = [...mockTests].sort(
    (a, b) =>
      parseStudyDate(a.date).getTime() - parseStudyDate(b.date).getTime(),
  );
  const average = mockTests.length
    ? Math.round(mockTests.reduce((n, m) => n + total(m), 0) / mockTests.length)
    : 0;
  const averages = fields.map((f) => ({
    name: f.label,
    average: mockTests.length
      ? Math.round(
          (mockTests.reduce((n, m) => n + m[f.key], 0) / mockTests.length) * 10,
        ) / 10
      : 0,
  }));
  const history = sorted.map((m, i) => ({
    name: `${i + 1}º`,
    title: m.title,
    correct: total(m),
  }));
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    if (
      fields.some(
        (f) =>
          !Number.isInteger(form[f.key]) || form[f.key] < 0 || form[f.key] > 45,
      )
    ) {
      setError("Cada área deve ter entre 0 e 45 acertos.");
      return;
    }
    if (form.date > dateKey()) {
      setError("Escolha a data em que você fez o simulado.");
      return;
    }
    onAddMockTest({ ...form, title: form.title.trim() });
    setShowForm(false);
    setForm(fresh());
  };
  return (
    <div className="screen-stack">
      <PageHeader
        eyebrow="TREINO DE PROVA"
        title="Simulados e resultados"
        description="Registre os acertos de cada prova e veja onde você está avançando."
        action={
          <button
            className="button-primary"
            onClick={() => {
              setError("");
              setShowForm(true);
            }}
          >
            <Plus size={16} />
            Registrar simulado
          </button>
        }
      />
      <section className="metrics-grid three">
        <Metric label="Simulados registrados" value={mockTests.length} />
        <Metric
          label="Média de acertos"
          value={mockTests.length ? `${average}/180` : "—"}
        />
        <Metric
          label="Melhor resultado"
          value={
            mockTests.length ? `${Math.max(...mockTests.map(total))}/180` : "—"
          }
        />
      </section>
      {mockTests.length ? (
        <>
          <div className="chart-grid">
            <ChartPanel
              title="Acertos ao longo dos simulados"
              description="Resultados em ordem de data. Cada prova tem até 180 questões."
            >
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <LineChart
                    data={history}
                    margin={{ left: -15, right: 18, top: 12, bottom: 12 }}
                  >
                    <CartesianGrid stroke="#29292f" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fill: "#9c9caa", fontSize: 11 }}
                    />
                    <YAxis
                      domain={[0, 180]}
                      width={44}
                      tick={{ fill: "#9c9caa", fontSize: 11 }}
                    />
                    <Tooltip
                      {...chartTooltip}
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.title ?? ""
                      }
                    />
                    <Line
                      type="monotone"
                      dataKey="correct"
                      name="Acertos"
                      stroke="#ed3544"
                      strokeWidth={3}
                      dot={{ r: 5, fill: "#ed3544" }}
                      isAnimationActive={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
            <ChartPanel
              title="Média por área"
              description="Compare os acertos em cada uma das quatro provas."
            >
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={averages}
                    layout="vertical"
                    margin={{ right: 18, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid stroke="#29292f" horizontal={false} />
                    <XAxis
                      type="number"
                      domain={[0, 45]}
                      tick={{ fill: "#9999a7", fontSize: 11 }}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      width={82}
                      tick={{ fill: "#b7b7c4", fontSize: 11 }}
                    />
                    <Tooltip {...chartTooltip} />
                    <Bar
                      dataKey="average"
                      name="Média de acertos"
                      barSize={22}
                      fill="#ed3544"
                      radius={[0, 5, 5, 0]}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          </div>
          <section className="surface-panel">
            <div className="panel-heading">
              <h2>Seu histórico</h2>
              <p>Os resultados mais recentes aparecem primeiro.</p>
            </div>
            <div className="mock-history">
              {[...sorted].reverse().map((m) => (
                <article className="mock-result" key={m.id}>
                  <header>
                    <div>
                      <span>{displayDate(m.date)}</span>
                      <h3>{m.title}</h3>
                    </div>
                    <button
                      className="icon-button danger"
                      aria-label={`Excluir ${m.title}`}
                      onClick={() => {
                        if (confirm("Excluir este simulado?"))
                          onDeleteMockTest(m.id);
                      }}
                    >
                      <Trash2 size={17} />
                    </button>
                  </header>
                  <strong className="mock-total">
                    {total(m)}
                    <small> / 180 acertos</small>
                  </strong>
                  <div className="area-results">
                    {fields.map((f) => (
                      <div key={f.key}>
                        <span>{f.label}</span>
                        <strong>{m[f.key]}/45</strong>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </>
      ) : (
        <EmptyState title="Seu primeiro simulado começa este histórico">
          Adicione um resultado para ver seus gráficos. As notas de TRI não são
          estimadas a partir do número de acertos.
        </EmptyState>
      )}
      {showForm && (
        <Modal title="Registrar simulado" onClose={() => setShowForm(false)}>
          <form className="app-form" onSubmit={submit}>
            <label>
              Nome do simulado
              <input
                required
                maxLength={120}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ex.: ENEM 2025 — primeira aplicação"
              />
            </label>
            <label>
              Data da prova
              <input
                required
                type="date"
                max={dateKey()}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <div className="form-grid">
              {fields.map((f) => (
                <label key={f.key}>
                  {f.label} (até 45)
                  <input
                    required
                    type="number"
                    min="0"
                    max="45"
                    step="1"
                    value={form[f.key]}
                    onChange={(e) =>
                      setForm({ ...form, [f.key]: Number(e.target.value) })
                    }
                  />
                </label>
              ))}
            </div>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <div className="form-actions">
              <button
                type="button"
                className="button-secondary"
                onClick={() => setShowForm(false)}
              >
                Cancelar
              </button>
              <button type="submit" className="button-primary">
                Salvar simulado
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
