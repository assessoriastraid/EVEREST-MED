import type { StudyData } from "../hooks/useStudyData";
import { weeklyValidationCounts } from "../utils/journey";
import { masteryEvidence } from "../utils/retention";
import { AnimatedValue } from "./ui/AnimatedValue";

type Kind = "MA" | "IVT" | "RDA" | "IPC" | "IDV";

export function MetricVisual({ kind, value, data, availableHours, targetScore, targetUnit, mode }: {
  kind: Kind;
  value: number | null;
  data: StudyData;
  availableHours: number | null;
  targetScore?: number;
  targetUnit?: string;
  mode?: "prova" | "habilidade";
}) {
  if (kind === "MA") {
    const max = Math.max(1, value ?? 0, availableHours ?? 0);
    const availablePosition = availableHours === null ? null : Math.min(100, availableHours / max * 100);
    return <div className="metric-chart metric-bars" role="img"
      aria-label={value === null ? "Carga estimada ainda indisponível" : "Carga estimada " + Math.round(value) + " horas; limite de " + Math.round(availableHours ?? 0) + " horas disponíveis"}>
      <span><span>Carga estimada <b><AnimatedValue value={value === null ? "—" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " h"} /></b></span>
        <span className="metric-bar-track"><i style={{ width: Math.min(100, (value ?? 0) / max * 100) + "%", minWidth: value && value > 0 ? 4 : 0 }} />{availablePosition !== null && <em className="metric-goal-tick" style={{ left: availablePosition + "%" }} />}</span></span>
      <span><span>Horas disponíveis <b><AnimatedValue value={availableHours === null ? "—" : Math.round(availableHours).toLocaleString("pt-BR") + " h"} /></b></span>
        <span className="metric-bar-track"><i style={{ width: Math.min(100, (availableHours ?? 0) / max * 100) + "%" }} /></span></span>
      <small className="metric-goal-note">{availableHours === null ? "Defina sua disponibilidade no plano" : value == null ? "Aguardando carga estimada" : value <= availableHours ? `${Math.round(availableHours - value).toLocaleString("pt-BR")} h de margem no plano` : `Faltam ${Math.round(value - availableHours).toLocaleString("pt-BR")} h no plano`}</small>
    </div>;
  }
  if (kind === "IDV") {
    if (value === null) return <div className="metric-chart metric-target metric-target-empty" role="status">
      <strong>Aguardando primeira avaliação</strong>
      <small>{targetScore != null ? `Meta definida · ${targetScore.toLocaleString("pt-BR")} ${targetUnit ?? "pontos"}` : "Defina uma meta e registre uma avaliação para acompanhar o desempenho."}</small>
    </div>;
    const percent = Math.min(100, Math.max(0, value ?? 0));
    return <div className="metric-chart metric-target" role="img"
      aria-label={Math.round(value) + " por cento da meta de desempenho"}>
      <div className="metric-target-track"><i style={{ width: percent + "%" }} /></div>
      <div className="metric-scale"><small>0%</small><small>{targetScore ? "Meta · 100%" : "Defina uma meta"}</small></div>
      {targetScore != null && <small className="metric-goal-note">Meta definida · {targetScore.toLocaleString("pt-BR")} {targetUnit ?? "pontos"}</small>}
    </div>;
  }
  if (kind === "IVT") {
    const scale = Math.max(120, Math.ceil(Math.min(200, value ?? 0) / 20) * 20);
    return <div className="metric-chart metric-viability"
      aria-label={value === null ? "Viabilidade sem dados" : `${Math.round(value)}% de viabilidade; o objetivo é alcançar 100%`}>
      <div className="metric-viability-head"><span>Capacidade do plano</span><b><AnimatedValue value={value === null ? "—" : value > 200 ? ">200%" : `${Math.round(value)}%`} /></b></div>
      <div className="metric-viability-track" role="img" aria-label="Barra de viabilidade com meta de 100 por cento">
        <i style={{ width: `${Math.max(0, Math.min(100, (value ?? 0) / scale * 100))}%` }} />
        <em className="metric-goal-tick" style={{ left: `${100 / scale * 100}%` }} />
      </div>
      <div className="metric-scale"><small>0%</small><small>Meta · 100%</small><small>{scale}%</small></div>
      <small className="metric-goal-note">{value === null ? "Defina carga e disponibilidade" : value > 200 ? "Mais do dobro das horas necessárias está disponível" : value >= 100 ? "Há horas suficientes para a carga estimada" : `Faltam ${Math.ceil(100 - value)} pontos percentuais para viabilizar o plano`}</small>
    </div>;
  }
  if (kind === "RDA") {
    const counts = weeklyValidationCounts(data);
    const goal = value == null ? null : Math.ceil(value);
    const scale = Math.max(1, ...counts, goal ?? 0);
    return <div className="metric-chart metric-rhythm" aria-label={"Conteúdos validados por semana, das semanas anteriores à atual: " + counts.join(", ") + (goal != null ? `; meta atual de ${goal} por semana` : "")}>
      <div className="metric-rhythm-summary"><span>Últimos 7 dias <b><AnimatedValue value={`${counts[3]} conteúdos`} /></b></span><span>Meta atual <b><AnimatedValue value={goal == null ? "—" : `${goal} conteúdos`} /></b></span></div>
      <div className="metric-rhythm-chart" role="img" aria-label="Barras vermelhas: conteúdos validados. Marca dourada: meta semanal atual.">
        {counts.map((count, index) => <div className="metric-rhythm-week" key={index}>
          <small>{index === 3 ? "Atual" : `${3 - index} sem atrás`}</small>
          <span className="metric-rhythm-track"><i style={{ width: `${count / scale * 100}%` }} />{goal != null && <em className="metric-rhythm-goal" style={{ left: `${goal / scale * 100}%` }} />}</span>
          <b><AnimatedValue value={count} /></b>
        </div>)}
      </div>
      <small className="metric-goal-note">{goal == null ? "Defina disponibilidade e prazo para calcular a meta" : counts[3] >= goal ? "Ritmo dos últimos 7 dias atingiu a meta atual" : `Faltam ${goal - counts[3]} conteúdos para a meta dos últimos 7 dias`}</small>
    </div>;
  }
  const evidence = masteryEvidence(data);
  const areas = [...new Set(data.topics.map((topic) => topic.area))].slice(0, 5);
  const ratios = areas.map((area) => {
    const topics = data.topics.filter((topic) => topic.area === area);
    return topics.filter((topic) => evidence.get(topic.id)).length / topics.length;
  });
  return <div className="metric-chart metric-area-progress" aria-label="Validação por área">
    <p>{value === null ? `Adicione conteúdos para acompanhar ${mode === "habilidade" ? "o domínio" : "a preparação"}.` : value === 0 ? "Primeira validação ainda não registrada" : "Progresso dos conteúdos validados"}</p>
    <div className="metric-ipc-total" role="img" aria-label={value === null ? "Índice indisponível" : value.toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " de 200 pontos"}>
      <i style={{ width: Math.min(100, Math.max(0, (value ?? 0) / 2)) + "%" }} />
      <em className="metric-goal-tick" /><span>0</span><span>Meta · 200</span>
    </div>
    <div className="metric-area-list">
      {areas.map((area, index) => <div key={area} className="metric-area-row">
        <span>{area}</span><b><AnimatedValue value={`${Math.round(ratios[index] * 100)}%`} /></b>
        <div className="metric-area-track" role="img" aria-label={area + ": " + Math.round(ratios[index] * 100) + "% validado"}>
          <i style={{ width: Math.round(ratios[index] * 100) + "%" }} />
        </div>
      </div>)}
      {!areas.length && <small>Adicione conteúdos às áreas da jornada.</small>}
    </div>
  </div>;
}
