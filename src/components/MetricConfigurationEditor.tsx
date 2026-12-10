import type { LearningMetric, ModuleId } from "../utils/learningGoals";

export const metricSourceOptions: { id: ModuleId; label: string; fields: { id: string; label: string }[] }[] = [
  { id: "questions", label: "Questões / exercícios", fields: [{ id: "count", label: "Quantidade" }, { id: "correct", label: "Acertos" }, { id: "accuracy", label: "Taxa de acertos" }] },
  { id: "mocks", label: "Simulados / testes", fields: [{ id: "score", label: "Última pontuação" }, { id: "count", label: "Quantidade" }, { id: "weeklyCount", label: "Por semana" }, { id: "monthlyCount", label: "Por mês" }] },
  { id: "evaluations", label: "Avaliações", fields: [{ id: "score:test", label: "Pontuação em teste" }, { id: "score:theory", label: "Pontuação teórica" }, { id: "score:practical", label: "Pontuação prática" }, { id: "count", label: "Quantidade" }] },
  { id: "projects", label: "Projetos", fields: [{ id: "count", label: "Quantidade" }, { id: "score:project", label: "Pontuação do projeto" }] },
  { id: "essays", label: "Redações", fields: [{ id: "count", label: "Quantidade" }, { id: "score:essay", label: "Pontuação da redação" }] },
  { id: "method", label: "Método", fields: [{ id: "validated", label: "Conteúdos validados" }, { id: "ipc", label: "Prontidão / 200" }] },
  { id: "hours", label: "Tempo", fields: [{ id: "hours", label: "Horas registradas" }] },
];
const sources = metricSourceOptions;
const nullableNumber = (value: string) => value === "" ? undefined : Number(value);

export function MetricConfigurationEditor({ metric, onChange, onRemove }: {
  metric: LearningMetric; onChange: (next: LearningMetric) => void; onRemove: () => void;
}) {
  const patch = (values: Partial<LearningMetric>) => onChange({ ...metric, ...values } as LearningMetric);
  const currentModuleId = metric.source.kind === "module" ? metric.source.moduleId : sources[0].id;
  const currentSource = sources.find((item) => item.id === currentModuleId);
  return <article className="learning-metric-editor">
    <div className="learning-management-grid"><label>Nome do indicador<input value={metric.label} onChange={(event) => patch({ label: event.target.value })} /></label>
      <label>Tipo<select value={metric.kind} onChange={(event) => {
        if (event.target.value === "quantitative") onChange({ id: metric.id, label: metric.label, kind: "quantitative", unit: "unidades", direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } });
        else onChange({ id: metric.id, label: metric.label, kind: "qualitative", completion: { kind: "evidence", criterion: "Descreva a evidência de conclusão." }, source: { kind: "manual" }, update: { kind: "manual" } });
      }}><option value="quantitative">Quantitativo</option><option value="qualitative">Qualitativo</option></select></label>
    </div>
    <div className="learning-management-grid">
      <label>Atualização<select value={metric.source.kind} onChange={(event) => {
        if (event.target.value === "manual") onChange({ ...metric, source: { kind: "manual" }, update: { kind: "manual" } });
        else if (metric.kind === "quantitative") onChange({ ...metric, source: { kind: "module", moduleId: sources[0].id, field: sources[0].fields[0].id }, update: { kind: "automatic", aggregation: "latest" } });
      }}><option value="manual">Manual</option>{metric.kind === "quantitative" && <option value="module">Automática</option>}</select></label>
      <label>Prazo<input type="date" value={metric.deadline ?? ""} onChange={(event) => patch({ deadline: event.target.value || undefined })} /></label>
    </div>
    {metric.kind === "quantitative" ? <div className="learning-management-grid">
      <label>Unidade<input value={metric.unit} onChange={(event) => patch({ unit: event.target.value })} /></label>
      <label>Valor inicial<input type="number" min="0" step="any" value={metric.initial ?? ""} onChange={(event) => patch({ initial: nullableNumber(event.target.value) })} /></label>
      {metric.source.kind === "manual" && <label>Valor atual<input type="number" min="0" step="any" value={metric.current ?? ""} onChange={(event) => patch({ current: nullableNumber(event.target.value) })} /></label>}
      <label>Valor pretendido<input type="number" min="0" step="any" value={metric.target ?? ""} onChange={(event) => patch({ target: nullableNumber(event.target.value), completion: event.target.value ? { kind: "threshold", target: Number(event.target.value), direction: metric.direction } : undefined })} /></label>
      <label>Critério<select value={metric.direction} onChange={(event) => { const direction = event.target.value as "at-least" | "at-most" | "exact"; patch({ direction, completion: metric.target === undefined ? undefined : { kind: "threshold", target: metric.target, direction } }); }}><option value="at-least">Pelo menos</option><option value="at-most">No máximo</option><option value="exact">Exatamente</option></select></label>
    </div> : <div className="learning-management-grid"><label>Estado inicial<input value={metric.initial ?? ""} onChange={(event) => patch({ initial: event.target.value })} /></label><label>Estado atual<input value={metric.current ?? ""} onChange={(event) => patch({ current: event.target.value })} /></label><label>Evidência<textarea rows={2} value={metric.evidence ?? ""} onChange={(event) => patch({ evidence: event.target.value })} /></label><label>Critério de conclusão<textarea rows={2} value={metric.completion.criterion} onChange={(event) => patch({ completion: { kind: "evidence", criterion: event.target.value } } as Partial<LearningMetric>)} /></label></div>}
    {metric.kind === "quantitative" && metric.source.kind === "module" && <div className="learning-management-grid">
      <label>Fonte dos dados<select value={metric.source.moduleId} onChange={(event) => { const source = sources.find((item) => item.id === event.target.value)!; patch({ source: { kind: "module", moduleId: source.id, field: source.fields[0].id } }); }}>{sources.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
      <label>Campo<select value={metric.source.field} onChange={(event) => patch({ source: { kind: "module", moduleId: metric.source.kind === "module" ? metric.source.moduleId : sources[0].id, field: event.target.value } })}>{currentSource?.fields.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
      <label>Cálculo<select value={metric.update.kind === "automatic" ? metric.update.aggregation : "latest"} onChange={(event) => patch({ update: { kind: "automatic", aggregation: event.target.value as "latest" | "sum" | "count" | "average" } })}><option value="latest">Último valor</option><option value="sum">Soma comparável</option><option value="count">Contagem</option><option value="average">Média comparável</option></select></label>
    </div>}
    <button type="button" className="button-secondary" onClick={onRemove}>Remover indicador</button>
  </article>;
}
