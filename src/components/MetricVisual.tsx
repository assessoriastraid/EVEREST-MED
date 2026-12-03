import type { StudyData } from "../hooks/useStudyData";
import { ordinal } from "../utils/journey";
import { masteryEvidence } from "../utils/retention";
import { dateKey } from "../utils/dates";

type Kind = "MA" | "IVT" | "RDA" | "IPC" | "IDV";

export function MetricVisual({ kind, value, data, availableHours }: {
  kind: Kind;
  value: number | null;
  data: StudyData;
  availableHours: number | null;
}) {
  if (kind === "MA") {
    const max = Math.max(1, value ?? 0, availableHours ?? 0);
    return <div className="metric-chart metric-bars" role="img"
      aria-label={value === null ? "Carga estimada ainda indisponível" : "Carga estimada " + Math.round(value) + " horas, disponíveis " + Math.round(availableHours ?? 0) + " horas"}>
      <span><span>Carga estimada <b>{value === null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " h"}</b></span>
        <i style={{ width: Math.min(100, (value ?? 0) / max * 100) + "%", minWidth: value && value > 0 ? 4 : 0 }} /></span>
      <span><span>Horas disponíveis <b>{availableHours === null ? "—" : Math.round(availableHours).toLocaleString("pt-BR") + " h"}</b></span>
        <i style={{ width: Math.min(100, (availableHours ?? 0) / max * 100) + "%" }} /></span>
    </div>;
  }
  if (kind === "IDV") {
    const percent = Math.min(100, Math.max(0, value ?? 0));
    return <div className="metric-chart metric-target" role="img"
      aria-label={value === null ? "Sem avaliação registrada para comparar à meta" : Math.round(value) + " por cento da meta de desempenho"}>
      <div className="metric-target-track"><i style={{ width: percent + "%" }} /><span /></div>
      <div className="metric-scale"><small>0%</small><small>{data.targetScore ? "Meta · 100%" : "Defina uma meta"}</small></div>
    </div>;
  }
  if (kind === "IVT") {
    const percent = Math.min(100, Math.max(0, value ?? 0));
    return <div className="metric-chart metric-arc" role="img"
      aria-label={value === null ? "Sem dados para o indicador" : Math.round(value) + " por cento, referência visual de 100 por cento"}>
      <svg viewBox="0 0 160 78" aria-hidden="true">
        <path d="M15 72 A65 65 0 0 1 145 72" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" opacity=".18" />
        <path d="M15 72 A65 65 0 0 1 145 72" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round"
          pathLength="100" strokeDasharray={percent + " 100"} />
      </svg>
      <small>{value !== null && value > 100 ? "Acima da referência de 100%" : "Referência · 100%"}</small>
    </div>;
  }
  if (kind === "RDA") {
    const today = ordinal(dateKey());
    const counts = [0, 0, 0, 0];
    for (const session of data.fiveStepSessions) {
      const age = today - ordinal(session.date ?? "");
      if (!session.interrupted && session.passedValidation && Number.isFinite(age) && age >= 0 && age < 28)
        counts[3 - Math.floor(age / 7)]++;
    }
    const peak = Math.max(1, ...counts);
    const points = counts.map((count, index) => (8 + index * 48) + "," + (48 - count / peak * 35)).join(" ");
    return <div className="metric-chart metric-line" role="img"
      aria-label={"Conteúdos validados nas últimas quatro semanas: " + counts.join(", ")}>
      <svg viewBox="0 0 160 54" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 48H160" stroke="currentColor" opacity=".2" />
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {counts.map((count, index) => <circle key={index} cx={8 + index * 48} cy={48 - count / peak * 35} r="3" fill="currentColor" />)}
      </svg>
      <div className="metric-scale"><small>Há 4 semanas</small><small>Esta semana</small></div>
      <small>Validações nas últimas 4 semanas</small>
    </div>;
  }
  const evidence = masteryEvidence(data);
  const areas = [...new Set(data.topics.map((topic) => topic.area))].slice(0, 5);
  const ratios = areas.map((area) => {
    const topics = data.topics.filter((topic) => topic.area === area);
    return topics.filter((topic) => evidence.get(topic.id)).length / topics.length;
  });
  const vertices = Array.from({ length: 5 }, (_, index) => {
    const angle = -Math.PI / 2 + index * Math.PI * 2 / 5;
    return { x: 80 + Math.cos(angle) * 42, y: 36 + Math.sin(angle) * 30 };
  });
  const polygon = vertices.map(({ x, y }, index) => {
    const ratio = ratios[index] ?? 0;
    return (80 + (x - 80) * ratio) + "," + (36 + (y - 36) * ratio);
  }).join(" ");
  return <div className="metric-chart metric-radar" role="img"
    aria-label={areas.length ? "Validação por área: " + areas.map((area, index) => area + " " + Math.round(ratios[index] * 100) + "%").join(", ") : "Adicione conteúdos para ver validação por área"}>
    <svg viewBox="0 0 160 72" aria-hidden="true">
      <polygon points={vertices.map(({ x, y }) => x + "," + y).join(" ")} fill="none" stroke="currentColor" opacity=".28" />
      {vertices.map(({ x, y }, index) => <path key={index} d={"M80 36L" + x + " " + y} stroke="currentColor" opacity=".16" />)}
      <polygon points={polygon} fill="currentColor" fillOpacity=".28" stroke="currentColor" strokeWidth="2" />
    </svg>
    {areas.length > 0 && <div className="metric-radar-legend">{areas.map((area, index) =>
      <span key={area}>{area} <b>{Math.round(ratios[index] * 100)}%</b></span>
    )}</div>}
    <small>Validação por área</small>
  </div>;
}
