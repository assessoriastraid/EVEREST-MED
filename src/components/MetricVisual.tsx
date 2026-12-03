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
    const availablePosition = availableHours === null ? null : Math.min(100, availableHours / max * 100);
    return <div className="metric-chart metric-bars" role="img"
      aria-label={value === null ? "Carga estimada ainda indisponível" : "Carga estimada " + Math.round(value) + " horas; limite de " + Math.round(availableHours ?? 0) + " horas disponíveis"}>
      <span><span>Carga estimada <b>{value === null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " h"}</b></span>
        <span className="metric-bar-track"><i style={{ width: Math.min(100, (value ?? 0) / max * 100) + "%", minWidth: value && value > 0 ? 4 : 0 }} />{availablePosition !== null && <em className="metric-goal-tick" style={{ left: availablePosition + "%" }} />}</span></span>
      <span><span>Horas disponíveis <b>{availableHours === null ? "—" : Math.round(availableHours).toLocaleString("pt-BR") + " h"}</b></span>
        <span className="metric-bar-track"><i style={{ width: Math.min(100, (availableHours ?? 0) / max * 100) + "%" }} /></span></span>
      <small className="metric-goal-note">{availableHours === null ? "Defina sua disponibilidade no plano" : `Limite do plano · ${Math.round(availableHours).toLocaleString("pt-BR")} h`}</small>
    </div>;
  }
  if (kind === "IDV") {
    const percent = Math.min(100, Math.max(0, value ?? 0));
    return <div className="metric-chart metric-target" role="img"
      aria-label={value === null ? "Sem avaliação registrada para comparar à meta" : Math.round(value) + " por cento da meta de desempenho"}>
      <div className="metric-target-track"><i style={{ width: percent + "%" }} /><span /></div>
      <div className="metric-scale"><small>0%</small><small>{data.targetScore ? "Meta · 100%" : "Defina uma meta"}</small></div>
      {data.targetScore != null && <small className="metric-goal-note">Meta definida · {data.targetScore.toLocaleString("pt-BR")} pontos</small>}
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
        <circle className="metric-arc-goal" cx="145" cy="72" r="6" />
      </svg>
      <small className="metric-goal-note">Meta · 100% de viabilidade {value !== null && value > 100 ? "(superada)" : ""}</small>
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
    const peak = Math.max(1, ...counts, value ?? 0);
    const targetY = value != null && value > 0 ? 48 - value / peak * 35 : null;
    const points = counts.map((count, index) => (8 + index * 48) + "," + (48 - count / peak * 35)).join(" ");
    return <div className="metric-chart metric-line" role="img"
      aria-label={"Conteúdos validados nas últimas quatro semanas: " + counts.join(", ") + (value != null ? "; meta semanal de " + value.toFixed(1) : "")}>
      <svg viewBox="0 0 160 54" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 48H160" stroke="currentColor" opacity=".2" />
        {targetY !== null && <path className="metric-line-goal" d={`M0 ${targetY}H160`} />}
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        {counts.map((count, index) => <circle key={index} cx={8 + index * 48} cy={48 - count / peak * 35} r="3" fill="currentColor" />)}
      </svg>
      <div className="metric-scale"><small>Há 4 semanas</small><small>Esta semana</small></div>
      <small>Validações nas últimas 4 semanas</small>
      <small className="metric-goal-note">{value != null ? `Linha pontilhada · ritmo necessário ${value.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}/sem` : "Ritmo necessário aparece após definir o plano"}</small>
    </div>;
  }
  const evidence = masteryEvidence(data);
  const areas = [...new Set(data.topics.map((topic) => topic.area))].slice(0, 5);
  const ratios = areas.map((area) => {
    const topics = data.topics.filter((topic) => topic.area === area);
    return topics.filter((topic) => evidence.get(topic.id)).length / topics.length;
  });
  return <div className="metric-chart metric-area-progress" aria-label="Validação por área">
    <p>{value === null ? "Adicione conteúdos para acompanhar a preparação." : value === 0 ? "Primeira validação ainda não registrada" : "Progresso dos conteúdos validados"}</p>
    <div className="metric-ipc-total" role="img" aria-label={value === null ? "Índice indisponível" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " de 200 pontos"}>
      <i style={{ width: Math.min(100, Math.max(0, (value ?? 0) / 2)) + "%" }} />
      <em className="metric-goal-tick" /><span>0</span><span>Meta · 200</span>
    </div>
    <div className="metric-area-list">
      {areas.map((area, index) => <div key={area} className="metric-area-row">
        <span>{area}</span><b>{Math.round(ratios[index] * 100)}%</b>
        <div className="metric-area-track" role="img" aria-label={area + ": " + Math.round(ratios[index] * 100) + "% validado"}>
          <i style={{ width: Math.round(ratios[index] * 100) + "%" }} />
        </div>
      </div>)}
      {!areas.length && <small>Sem áreas cadastradas.</small>}
    </div>
  </div>;
}
