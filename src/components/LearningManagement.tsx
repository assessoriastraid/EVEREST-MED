import { useEffect, useRef, useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { SubjectInfo } from "../data/subjectPillarsData";
import type { LearningGoalConfig, LearningTemplate, LearningMetric, ModuleId } from "../utils/learningGoals";
import { createGoalConfig, templateCatalog, validTemplate, validateGoalConfig } from "../utils/learningGoals";
import { LearningGoalWizard } from "./LearningGoalWizard";
import { KnowledgeManagement } from "./KnowledgeManagement";
import { MetricConfigurationEditor } from "./MetricConfigurationEditor";
import { GoalSpecificSettings } from "./GoalSpecificSettings";
import type { Plan } from "../utils/journey";
import type { StudyTopic } from "../types";
import { validKnowledgePlacement } from "../utils/knowledgePlacement";
import "./learning-management.css";

type Props = {
  config: LearningGoalConfig;
  data: StudyData;
  objectives: { id: string; objective: string; data: StudyData }[];
  customTemplates: LearningTemplate[];
  onSaveConfig: (config: LearningGoalConfig, pillars: SubjectInfo[], topics: StudyTopic[]) => void;
  onCreate: (config: LearningGoalConfig, plan: Plan, pillars: SubjectInfo[], topics: StudyTopic[]) => void;
  onSelect: (id: string) => void;
  onSaveTemplate: (template: LearningTemplate) => void;
  onImport: (raw: Record<string, unknown>) => void;
  profileName?: string;
  saving: boolean;
  saveError: string;
  onRetrySave: () => void;
};

const moduleIds: ModuleId[] = ["dashboard", "calendar", "pillars", "subjects", "method", "questions", "mocks", "essays", "projects", "evaluations", "flashcards", "errors", "reviews", "analytics", "hours", "achievements", "rewards"];
const clean = (value: string) => value.trim();
const slug = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || crypto.randomUUID();

export function LearningManagement({ config, data, objectives, customTemplates, onSaveConfig, onCreate, onSelect, onSaveTemplate, onImport, profileName, saving, saveError, onRetrySave }: Props) {
  const [draft, setDraft] = useState<LearningGoalConfig>(() => structuredClone(config));
  const [pillarDraft, setPillarDraft] = useState<SubjectInfo[]>(() => structuredClone(data.pillarsData));
  const [topicDraft, setTopicDraft] = useState<StudyTopic[]>(() => structuredClone(data.topics));
  const [wizard, setWizard] = useState(false);
  const [newMetric, setNewMetric] = useState("");
  const [newModule, setNewModule] = useState<ModuleId>("projects");
  const [newTemplate, setNewTemplate] = useState("");
  const [message, setMessage] = useState("");
  const [fileError, setFileError] = useState("");
  const saveInFlight = useRef(false);
  const previous = useRef({ config, pillars: data.pillarsData, topics: data.topics });
  useEffect(() => {
    const before = previous.current;
    if (before.config !== config)
      setDraft((current) => JSON.stringify(current) === JSON.stringify(before.config) ? structuredClone(config) : current);
    if (before.pillars !== data.pillarsData)
      setPillarDraft((current) => JSON.stringify(current) === JSON.stringify(before.pillars) ? structuredClone(data.pillarsData) : current);
    if (before.topics !== data.topics)
      setTopicDraft((current) => JSON.stringify(current) === JSON.stringify(before.topics) ? structuredClone(data.topics) : current);
    previous.current = { config, pillars: data.pillarsData, topics: data.topics };
  }, [config, data.pillarsData, data.topics]);
  useEffect(() => {
    if (saving && message === "Configuração enviada para salvar.") saveInFlight.current = true;
    if (!saving && saveInFlight.current) {
      saveInFlight.current = false;
      setMessage(saveError ? "" : "Configuração salva.");
    }
  }, [saving, saveError, message]);
  const patch = (change: Partial<LearningGoalConfig>) => { setDraft((current) => ({ ...current, ...change })); setMessage(""); };
  const templates = [...templateCatalog, ...customTemplates];
  const isEnem = config.templateId === "enem";
  const changed = JSON.stringify(draft) !== JSON.stringify(config) || JSON.stringify(pillarDraft) !== JSON.stringify(data.pillarsData) || JSON.stringify(topicDraft) !== JSON.stringify(data.topics);
  const save = () => {
    const next = { ...draft, identification: { ...draft.identification, name: clean(draft.identification.name) } };
    if (!validateGoalConfig(next, templates)) { setMessage("Revise os campos do objetivo antes de salvar."); return; }
    if (!validKnowledgePlacement(next, pillarDraft, topicDraft, data.pillarsData, data.topics)) {
      setMessage("Revise os nomes e as áreas da estrutura de conhecimento."); return;
    }
    const byId = new Map(topicDraft.map((topic) => [topic.id, topic]));
    const historicalIds = new Set([
      ...data.fiveStepSessions.map((row) => row.topicId),
      ...data.questionHistory.flatMap((row) => row.topicId ? [row.topicId] : []),
      ...data.errorBank.flatMap((row) => row.topicId ? [row.topicId] : []),
      ...(data.reviewLog ?? []).map((row) => row.topicId),
      ...(data.activities ?? []).map((row) => row.topicId),
    ]);
    if (data.topics.some((topic) => historicalIds.has(topic.id) && (
      !byId.has(topic.id) || byId.get(topic.id)?.name !== topic.name ||
      byId.get(topic.id)?.subjectName !== topic.subjectName || byId.get(topic.id)?.area !== topic.area
    ))) {
      setMessage("Este conteúdo tem histórico vinculado. Mantenha nome, matéria e área para preservar os registros; você ainda pode editar competências e complexidade."); return;
    }
    onSaveConfig(next, pillarDraft, topicDraft); setDraft(next); setMessage("Configuração enviada para salvar.");
  };
  const modulePatch = (id: ModuleId, change: Partial<LearningGoalConfig["modules"][ModuleId]>) => patch({ modules: { ...draft.modules, [id]: { ...draft.modules[id], ...change } } });
  const moveModule = (id: ModuleId, direction: -1 | 1) => {
    const sorted = [...moduleIds].sort((a, b) => draft.modules[a].order - draft.modules[b].order);
    const index = sorted.indexOf(id);
    const other = sorted[index + direction];
    if (!other) return;
    patch({ modules: { ...draft.modules,
      [id]: { ...draft.modules[id], order: draft.modules[other].order },
      [other]: { ...draft.modules[other], order: draft.modules[id].order },
    } });
  };
  const metricPatch = (id: string, change: Partial<LearningMetric>) => patch({ metrics: draft.metrics.map((metric) => metric.id === id ? { ...metric, ...change } as LearningMetric : metric) });
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `everesty-${slug(config.identification.name)}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  if (wizard) return <LearningGoalWizard templates={templates} profileName={profileName} onCancel={() => setWizard(false)} onCreate={(next, plan, pillars, topics) => { onCreate(next, plan, pillars, topics); setWizard(false); }} />;
  return <section className="learning-management surface-panel" aria-labelledby="learning-management-title">
    <header className="learning-management-head"><div><span className="section-eyebrow">CONFIGURAÇÃO DA JORNADA</span><h2 id="learning-management-title">Gerenciamento de Aprendizagem</h2><p>Estrutura, módulos e critérios deste objetivo.</p></div><div className="button-row"><button type="button" className="button-primary" onClick={() => setWizard(true)}>Novo objetivo de aprendizagem</button>{changed && <button type="button" className="button-secondary" onClick={save}>Salvar configuração</button>}</div></header>
    {message && <p className="learning-management-message">{message}</p>}

    <details open><summary>2. Objetivos de aprendizagem</summary>
      <div className="learning-management-body"><div className="learning-goal-list">{objectives.map((goal) => <button type="button" key={goal.id} className={goal.id === config.id ? "selected" : ""} onClick={() => onSelect(goal.id)}>{goal.objective}<small>{goal.data.learningGoal?.mode === "habilidade" ? "Habilidade" : "Prova"}</small></button>)}</div>
        <div className="learning-management-grid"><label>Nome do objetivo<input value={draft.identification.name} onChange={(event) => patch({ identification: { ...draft.identification, name: event.target.value } })} /></label><label>Descrição<textarea rows={2} value={draft.identification.description} onChange={(event) => patch({ identification: { ...draft.identification, description: event.target.value } })} /></label><label>Prioridade<select value={draft.priority} onChange={(event) => patch({ priority: Number(event.target.value) })}>{[1,2,3,4,5].map((n) => <option value={n} key={n}>{n}</option>)}</select></label><label>Status<select value={draft.status} onChange={(event) => patch({ status: event.target.value as LearningGoalConfig["status"] })}><option value="planned">Planejado</option><option value="active">Ativo</option><option value="paused">Pausado</option><option value="completed">Concluído</option><option value="archived">Arquivado</option></select></label></div>
        {draft.status === "archived" && <p>Objetivos arquivados permanecem salvos e podem ser reativados aqui.</p>}
      </div>
    </details>

    <details><summary>3. Modalidades e modelos</summary><div className="learning-management-body"><p>Modalidade deste objetivo: <strong>{draft.mode === "prova" ? "Preparação para prova" : "Dominar nova habilidade"}</strong>. Modelo: <strong>{templates.find((item) => item.id === draft.templateId)?.label ?? draft.templateId}</strong>.</p><p>O modelo define a configuração inicial. As alterações abaixo pertencem somente a este objetivo.</p><div className="learning-management-grid"><label>Nome do novo modelo<input value={newTemplate} onChange={(event) => setNewTemplate(event.target.value)} placeholder="Minha configuração" /></label><button type="button" className="button-secondary" disabled={!newTemplate.trim()} onClick={() => { const id = `custom-${crypto.randomUUID()}`; const template: LearningTemplate = { id, label: newTemplate.trim(), mode: draft.mode, icon: draft.icon, color: draft.color, areas: structuredClone(draft.areas), settings: structuredClone(draft.settings), modules: structuredClone(draft.modules), terms: structuredClone(draft.terms), metrics: draft.metrics.map((metric) => ({ ...metric, initial: undefined, current: undefined, completedAt: undefined, ...(metric.kind === "qualitative" ? { evidence: undefined } : {}) })), pillars: structuredClone(pillarDraft), topics: topicDraft.map((topic) => ({ id: topic.id, name: topic.name, subjectName: topic.subjectName, area: topic.area, incidence: topic.incidence, level: topic.level, complexity: topic.complexity, sublevels: topic.sublevels ? [...topic.sublevels] : undefined, status: "Pendente" as const, notes: "" })) }; if (!validTemplate(template)) { setMessage("Revise a configuração antes de salvar o modelo."); return; } onSaveTemplate(template); setNewTemplate(""); setMessage("Modelo salvo para novos objetivos."); }}>Salvar como modelo reutilizável</button></div>{customTemplates.length > 0 && <p>Meus modelos: {customTemplates.map((item) => item.label).join(", ")}</p>}</div></details>

    <KnowledgeManagement config={draft} pillars={pillarDraft} topics={topicDraft} onConfig={patch} onPillars={setPillarDraft} onTopics={setTopicDraft} />

    <details><summary>5. Módulos e funcionalidades</summary><div className="learning-management-body"><p>Desativar um módulo oculta a tela e mantém o histórico salvo. Permissões da conta continuam valendo.</p><div className="learning-management-list">{[...moduleIds].sort((a,b) => draft.modules[a].order - draft.modules[b].order).map((id) => { const module = draft.modules[id]; return <div className="learning-management-module" key={id}><label className="learning-management-switch"><input type="checkbox" checked={module.enabled} onChange={(event) => { if (!event.target.checked) { const dependent = moduleIds.filter((other) => draft.modules[other].enabled && draft.modules[other].dependencies.includes(id)); if (dependent.length && !window.confirm(`${dependent.map((other) => draft.modules[other].label).join(", ")} dependem deste módulo. Desativar mesmo assim?`)) return; } modulePatch(id,{ enabled: event.target.checked }); }} disabled={id === "user"} /><span>{module.label}</span></label><input aria-label={`Renomear ${id}`} value={module.label} onChange={(event) => modulePatch(id, { label: event.target.value })} /><div className="learning-management-order"><button type="button" aria-label={`Subir ${module.label}`} onClick={() => moveModule(id, -1)}>↑</button><button type="button" aria-label={`Descer ${module.label}`} onClick={() => moveModule(id, 1)}>↓</button></div><div className="learning-management-module-extra"><label>Descrição<input value={module.description} onChange={(event) => modulePatch(id, { description: event.target.value })} /></label><label>Ícone<select value={module.icon} onChange={(event) => modulePatch(id, { icon: event.target.value })}><option value={id}>Padrão</option>{["House","CalendarDays","BookOpen","Target","Sparkles","NotebookPen","ListChecks","ScrollText","ClipboardCheck","Timer","Trophy","Gift","FolderKanban","Clock3"].map((icon) => <option value={icon} key={icon}>{icon}</option>)}</select></label>{module.dependencies.length > 0 && <small>Depende de: {module.dependencies.map((other) => draft.modules[other].label).join(", ")}</small>}</div></div>; })}</div><div className="button-row"><select aria-label="Tipo de módulo para adicionar" value={draft.modules[newModule].enabled ? moduleIds.find((id) => !draft.modules[id].enabled) ?? "" : newModule} onChange={(event) => setNewModule(event.target.value as ModuleId)}>{moduleIds.filter((id) => !draft.modules[id].enabled).map((id) => <option key={id} value={id}>{draft.modules[id].label}</option>)}</select><button type="button" className="button-secondary" disabled={!moduleIds.some((id) => !draft.modules[id].enabled)} onClick={() => { const id = draft.modules[newModule].enabled ? moduleIds.find((item) => !draft.modules[item].enabled) : newModule; if (id) modulePatch(id, { enabled: true }); }}>Adicionar módulo suportado</button></div><button type="button" className="button-secondary" onClick={() => { if (!window.confirm("Restaurar os módulos padrão deste modelo?")) return; const restored = createGoalConfig(draft.mode, draft.templateId, draft.id, draft.identification.name, templates); patch({ modules: restored.modules }); }}>Restaurar configuração do modelo</button></div></details>

    <details><summary>5.1. Nomenclaturas</summary><div className="learning-management-body learning-management-grid">{(Object.keys(draft.terms) as (keyof LearningGoalConfig["terms"])[]).map((key) => <label key={key}>{({ goal:"Objetivo",area:"Área",topic:"Conteúdo",session:"Sessão",assessment:"Avaliação",completion:"Conclusão" })[key]}<input value={draft.terms[key]} onChange={(event) => patch({ terms: { ...draft.terms, [key]: event.target.value } })} /></label>)}</div></details>

    <details><summary>6. Metas e avaliações</summary><div className="learning-management-body"><GoalSpecificSettings config={draft} onChange={(settings) => patch({ settings })} /><div className="learning-management-list">{draft.metrics.map((metric) => <MetricConfigurationEditor key={metric.id} metric={metric} onChange={(next) => patch({ metrics: draft.metrics.map((item) => item.id === metric.id ? next : item) })} onRemove={() => patch({ metrics: draft.metrics.filter((item) => item.id !== metric.id) })} />)}</div><div className="button-row"><input aria-label="Novo indicador" placeholder="Novo indicador quantitativo" value={newMetric} onChange={(event) => setNewMetric(event.target.value)} /><button type="button" className="button-secondary" disabled={!newMetric.trim()} onClick={() => { patch({ metrics: [...draft.metrics, { id: crypto.randomUUID(), kind: "quantitative", label: newMetric.trim(), unit: "unidades", direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } }] }); setNewMetric(""); }}>Adicionar indicador</button></div><p>Indicadores manuais só mudam quando você registrar um valor. Indicadores automáticos exigem dados compatíveis do módulo indicado.</p></div></details>

    <details><summary>7. Personalização</summary><div className="learning-management-body learning-management-grid"><label>Ícone<input value={draft.icon} onChange={(event) => patch({ icon: event.target.value })} /></label><label>Cor<input type="color" value={draft.color} onChange={(event) => patch({ color: event.target.value })} /></label><label>Início<input type="date" value={draft.start} onChange={(event) => patch({ start: event.target.value })} /></label><label>Prazo<input type="date" value={draft.deadline} onChange={(event) => patch({ deadline: event.target.value })} /></label></div></details>

    <details><summary>8. Gerenciamento de dados</summary><div className="learning-management-body"><p>Backup deste objetivo. A importação substitui os dados deste objetivo depois de sua confirmação.</p><div className="button-row"><button type="button" className="button-secondary" onClick={exportData}>Exportar dados</button><label className="button-secondary">Importar backup<input type="file" accept="application/json,.json" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { const parsed: unknown = JSON.parse(await file.text()); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw Error(); if (!window.confirm("Substituir os dados deste objetivo pelo backup selecionado?")) return; onImport(parsed as Record<string, unknown>); setFileError(""); } catch { setFileError("Não foi possível ler este backup."); } event.target.value = ""; }} /></label></div>{fileError && <p role="alert">{fileError}</p>}</div></details>
    {(changed || message || saving || saveError) && <div className="learning-management-footer">{(message || saving || saveError) && <p role={saveError && !saving ? "alert" : "status"} className="learning-management-message">{saving ? "Salvando configuração…" : saveError || message}</p>}{saveError && !saving && <button type="button" className="button-secondary" onClick={() => { setMessage("Configuração enviada para salvar."); onRetrySave(); }}>Tentar salvar novamente</button>}{changed && <><button type="button" className="button-secondary" onClick={() => { setDraft(structuredClone(config)); setPillarDraft(structuredClone(data.pillarsData)); setTopicDraft(structuredClone(data.topics)); setMessage(""); }}>Descartar</button><button type="button" className="button-primary" onClick={save}>Salvar configuração</button></>}</div>}
    {!isEnem && <p className="learning-management-note">O método EVEREST e suas regras de progressão permanecem iguais em qualquer modalidade.</p>}
  </section>;
}
