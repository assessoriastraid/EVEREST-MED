import type { LearningGoalConfig } from "../utils/learningGoals";

export function GoalSpecificSettings({ config, onChange }: { config: LearningGoalConfig; onChange: (settings: LearningGoalConfig["settings"]) => void }) {
  const settings = config.settings;
  if (settings.kind === "exam") {
    const patch = (change: Partial<typeof settings>) => onChange({ ...settings, ...change });
    const text = (key: "institution" | "board" | "format" | "syllabus" | "scoringSystem" | "correctionCriteria" | "preparationGoals" | "scoringUnit", label: string, long = false) => <label key={key}>{label}{long ? <textarea rows={3} value={settings[key] ?? ""} onChange={(event) => patch({ [key]: event.target.value })} /> : <input value={settings[key] ?? ""} onChange={(event) => patch({ [key]: event.target.value })} />}</label>;
    const number = (key: "questionCount" | "maximumScore" | "passingScore" | "durationMinutes" | "attemptsAllowed", label: string) => <label key={key}>{label}<input type="number" min={key === "maximumScore" || key === "passingScore" ? 0 : 1} step={key === "maximumScore" || key === "passingScore" ? "any" : 1} value={settings[key] ?? ""} onChange={(event) => patch({ [key]: event.target.value === "" ? undefined : Number(event.target.value) })} /></label>;
    return <section className="goal-specific-settings"><h3>Configuração da prova</h3><p>Informe os dados do seu edital. Modelos genéricos não presumem conteúdo oficial.</p><div className="goal-specific-grid">
      {text("institution", "Instituição responsável")}{text("board", "Banca examinadora")}{text("format", "Formato da prova")}{text("scoringUnit", "Unidade da pontuação")}
      {number("questionCount", "Quantidade de questões")}{number("durationMinutes", "Tempo de realização (min)")}{number("maximumScore", "Nota máxima")}{number("passingScore", "Nota mínima para aprovação")}{number("attemptsAllowed", "Tentativas previstas")}
      {text("syllabus", "Edital ou conteúdo programático", true)}{text("scoringSystem", "Sistema de pontuação", true)}{text("correctionCriteria", "Critérios de correção", true)}{text("preparationGoals", "Metas de preparação", true)}
    </div></section>;
  }
  const patch = (change: Partial<typeof settings>) => onChange({ ...settings, ...change });
  const text = (key: "initialLevel" | "desiredLevel" | "assessmentMethod" | "evidenceCriteria" | "theoreticalFoundations" | "practicalCompetencies" | "projects" | "learningGoals", label: string, long = false) => <label key={key}>{label}{long ? <textarea rows={3} value={settings[key] ?? ""} onChange={(event) => patch({ [key]: event.target.value })} /> : <input value={settings[key] ?? ""} onChange={(event) => patch({ [key]: event.target.value })} />}</label>;
  return <section className="goal-specific-settings"><h3>Configuração da habilidade</h3><p>Descreva o domínio que deseja demonstrar. Nenhum nível é concedido sem evidência.</p><div className="goal-specific-grid">
    {text("initialLevel", "Nível inicial")}{text("desiredLevel", "Nível pretendido")}{text("assessmentMethod", "Método de avaliação")}
    <label>Níveis de referência (um por linha)<textarea rows={3} value={settings.proficiencyLevels.join("\n")} onChange={(event) => patch({ proficiencyLevels: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} /></label>
    <label>Práticas por semana<input type="number" min={0} step={1} value={settings.practiceSessionsPerWeek ?? ""} onChange={(event) => patch({ practiceSessionsPerWeek: event.target.value === "" ? undefined : Number(event.target.value) })} /></label>
    {text("theoreticalFoundations", "Fundamentos teóricos", true)}{text("practicalCompetencies", "Competências práticas", true)}{text("projects", "Projetos de aplicação", true)}{text("evidenceCriteria", "Critérios de domínio", true)}{text("learningGoals", "Metas de aprendizagem", true)}
  </div></section>;
}
