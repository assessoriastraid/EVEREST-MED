import { useEffect, useRef, useState } from "react";
import { BookOpen, Boxes, ChartNoAxesCombined, Database, Flag, Layers3, ListChecks, Palette, Plus, Settings2, Target, Trophy } from "lucide-react";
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
import { validatedContent } from "../utils/learningEvidence";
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
  const [section, setSection] = useState<"overview" | "objectives" | "templates" | "knowledge" | "modules" | "terms" | "metrics" | "appearance" | "data">("overview");
  const [selectedModule, setSelectedModule] = useState<ModuleId>("dashboard");
  const [selectedMetricId, setSelectedMetricId] = useState("");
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
  const metricPatch = (id: string, next: LearningMetric) => patch({ metrics: draft.metrics.map((metric) => metric.id === id ? next : metric) });
  const exportData = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = `everesty-${slug(config.identification.name)}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const progress = validatedContent(data);
  const activeModules = moduleIds.filter((id) => draft.modules[id].enabled).length;
  const selectGoal = (id: string) => {
    if (id === config.id) return;
    if (changed && !window.confirm("Há alterações não salvas nesta jornada. Trocar de objetivo e descartá-las?")) return;
    onSelect(id);
  };
  const progressPercent = progress.total ? Math.round(progress.validated / progress.total * 100) : 0;
  const currentModule = draft.modules[selectedModule];
  const currentMetric = draft.metrics.find((metric) => metric.id === selectedMetricId) ?? draft.metrics[0];
  const navigation = [
    { id: "overview", label: "Visão rápida", icon: ChartNoAxesCombined },
    { id: "objectives", label: "Objetivos", icon: Flag },
    { id: "templates", label: "Modelos", icon: Layers3 },
    { id: "knowledge", label: "Conhecimento", icon: BookOpen },
    { id: "modules", label: "Módulos", icon: Boxes },
    { id: "terms", label: "Nomenclaturas", icon: Settings2 },
    { id: "metrics", label: "Metas e avaliações", icon: Target },
    { id: "appearance", label: "Personalização", icon: Palette },
    { id: "data", label: "Dados", icon: Database },
  ] as const;
  if (wizard) return <LearningGoalWizard templates={templates} profileName={profileName} onCancel={() => setWizard(false)} onCreate={(next, plan, pillars, topics) => { onCreate(next, plan, pillars, topics); setWizard(false); }} />;
  return <section className="learning-management surface-panel" aria-labelledby="learning-management-title">
    <header className="learning-management-head"><div><span className="section-eyebrow">USUÁRIO · CENTRAL DE APRENDIZAGEM</span><h2 id="learning-management-title">Sua jornada, sob seu controle.</h2><p>Selecione uma área para revisar e editar. Cada configuração pertence somente a este objetivo.</p></div><button type="button" className="button-primary" onClick={() => { if (changed && !window.confirm("Há alterações não salvas nesta jornada. Criar outro objetivo sem salvá-las?")) return; setWizard(true); }}><Plus size={16} /> Novo objetivo</button></header>
    <div className="learning-management-hero">
      <div className="learning-management-identity"><span className="learning-management-hero-icon"><Trophy size={23} /></span><div><span className="section-eyebrow">OBJETIVO ATUAL · {draft.mode === "prova" ? "PREPARAÇÃO PARA PROVA" : "DOMINAR HABILIDADE"}</span><h3>{draft.identification.name}</h3><p>{draft.identification.description || `Modelo ${templates.find((item) => item.id === draft.templateId)?.label ?? draft.templateId} · ${draft.status === "active" ? "Ativo" : draft.status === "archived" ? "Arquivado" : "Em configuração"}`}</p></div></div>
      <button type="button" className="button-secondary" onClick={() => setSection("objectives")}>Editar objetivo</button>
    </div>
    <div className="learning-management-stats" aria-label="Resumo da jornada">
      <div><span>Áreas</span><strong>{draft.areas.length}</strong><small>organizam o conhecimento</small></div>
      <div><span>Itens do percurso</span><strong>{progress.total}</strong><small>{data.topics.length} tópicos · {data.pillarsData.length} matérias</small></div>
      <div><span>Módulos ativos</span><strong>{activeModules}<small>/{moduleIds.length}</small></strong><small>personalize sua interface</small></div>
      <div><span>Indicadores</span><strong>{draft.metrics.length}</strong><small>acompanham suas metas</small></div>
    </div>
    <nav className="learning-management-nav" aria-label="Gerenciamento de aprendizagem">{navigation.map(({ id, label, icon: Icon }) => <button type="button" key={id} aria-current={section === id ? "page" : undefined} onClick={() => setSection(id)}><Icon size={17} aria-hidden="true" /><span>{label}</span></button>)}</nav>
    {message && <p className="learning-management-message" role="status">{message}</p>}
    {section === "overview" && <div className="learning-management-panel learning-overview-panel"><div className="learning-panel-head"><span className="section-eyebrow">PANORAMA DO OBJETIVO</span><h3>Visão rápida</h3><p>O progresso considera tópicos e subpilares validados pelo método EVEREST.</p></div>
      <div className="learning-overview-grid"><div className="learning-overview-progress"><div><span>Itens validados</span><strong>{progress.validated}<small> / {progress.total}</small></strong></div><div className="learning-progress-track" role="progressbar" aria-label="Itens validados" aria-valuenow={progress.validated} aria-valuemax={Math.max(1,progress.total)}><span style={{ width: `${progressPercent}%` }} /></div><small>{progressPercent}% do percurso validado · Prontidão {progress.ipc === null ? "—" : `${Math.round(progress.ipc)}/200`}</small></div>
      <div className="learning-overview-next"><span>Configuração da jornada</span><strong>{activeModules} módulos ativos</strong><p>Os módulos ativos definem o que aparece nesta jornada. Seus registros continuam salvos quando um módulo é ocultado.</p><button type="button" className="button-secondary" onClick={() => setSection("modules")}>Organizar módulos →</button></div></div>
      <div className="learning-quick-actions"><button type="button" onClick={() => setSection("knowledge")}><BookOpen size={17} /> Editar estrutura</button><button type="button" onClick={() => setSection("metrics")}><ListChecks size={17} /> Ajustar metas</button><button type="button" onClick={() => setSection("appearance")}><Palette size={17} /> Identidade visual</button></div>
    </div>}
    {section === "objectives" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">01 · MEUS OBJETIVOS</span><h3>Objetivos de aprendizagem</h3><p>Alterne entre jornadas e edite a identificação da jornada atual.</p></div><div className="learning-management-body"><div className="learning-goal-list">{objectives.map((goal) => <button type="button" key={goal.id} className={goal.id === config.id ? "selected" : ""} onClick={() => selectGoal(goal.id)}>{goal.objective}<small>{goal.data.learningGoal?.mode === "habilidade" ? "Habilidade" : "Prova"}</small></button>)}</div>
        <div className="learning-management-grid"><label>Nome do objetivo<input value={draft.identification.name} onChange={(event) => patch({ identification: { ...draft.identification, name: event.target.value } })} /></label><label>Descrição<textarea rows={2} value={draft.identification.description} onChange={(event) => patch({ identification: { ...draft.identification, description: event.target.value } })} /></label><label>Prioridade<select value={draft.priority} onChange={(event) => patch({ priority: Number(event.target.value) })}>{[1,2,3,4,5].map((n) => <option value={n} key={n}>{n}</option>)}</select></label><label>Status<select value={draft.status} onChange={(event) => patch({ status: event.target.value as LearningGoalConfig["status"] })}><option value="planned">Planejado</option><option value="active">Ativo</option><option value="paused">Pausado</option><option value="completed">Concluído</option><option value="archived">Arquivado</option></select></label></div>
        {draft.status === "archived" && <p>Objetivos arquivados permanecem salvos e podem ser reativados aqui.</p>}
      </div></div>}
    {section === "templates" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">02 · MODALIDADES</span><h3>Modelos de aprendizagem</h3><p>Crie um modelo reutilizável com a configuração atual.</p></div><div className="learning-management-body"><p>Modalidade deste objetivo: <strong>{draft.mode === "prova" ? "Preparação para prova" : "Dominar nova habilidade"}</strong>. Modelo: <strong>{templates.find((item) => item.id === draft.templateId)?.label ?? draft.templateId}</strong>.</p><p>O modelo define a configuração inicial. As alterações abaixo pertencem somente a este objetivo.</p><div className="learning-management-grid"><label>Nome do novo modelo<input value={newTemplate} onChange={(event) => setNewTemplate(event.target.value)} placeholder="Minha configuração" /></label><button type="button" className="button-secondary" disabled={!newTemplate.trim()} onClick={() => { const id = `custom-${crypto.randomUUID()}`; const template: LearningTemplate = { id, label: newTemplate.trim(), mode: draft.mode, icon: draft.icon, color: draft.color, areas: structuredClone(draft.areas), settings: structuredClone(draft.settings), modules: structuredClone(draft.modules), terms: structuredClone(draft.terms), metrics: draft.metrics.map((metric) => ({ ...metric, initial: undefined, current: undefined, completedAt: undefined, ...(metric.kind === "qualitative" ? { evidence: undefined } : {}) })), pillars: structuredClone(pillarDraft), topics: topicDraft.map((topic) => ({ id: topic.id, name: topic.name, subjectName: topic.subjectName, area: topic.area, incidence: topic.incidence, level: topic.level, complexity: topic.complexity, sublevels: topic.sublevels ? [...topic.sublevels] : undefined, status: "Pendente" as const, notes: "" })) }; if (!validTemplate(template)) { setMessage("Revise a configuração antes de salvar o modelo."); return; } onSaveTemplate(template); setNewTemplate(""); setMessage("Modelo salvo para novos objetivos."); }}>Salvar como modelo reutilizável</button></div>{customTemplates.length > 0 && <p>Meus modelos: {customTemplates.map((item) => item.label).join(", ")}</p>}</div></div>}
    {section === "knowledge" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">03 · ESTRUTURA</span><h3>Conhecimento</h3><p>Áreas → matérias → pilares → subpilares → conteúdos e competências.</p></div><KnowledgeManagement config={draft} pillars={pillarDraft} topics={topicDraft} onConfig={patch} onPillars={setPillarDraft} onTopics={setTopicDraft} /></div>}
    {section === "modules" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">04 · INTERFACE</span><h3>Módulos e funcionalidades</h3><p>Ative, renomeie e organize a navegação. Desativar um módulo mantém seu histórico salvo.</p></div><div className="learning-module-summary"><strong>{activeModules} ativos</strong><div className="learning-progress-track"><span style={{ width: `${activeModules / moduleIds.length * 100}%` }} /></div><small>{moduleIds.length - activeModules} ocultos</small></div>
      <div className="learning-editor-layout"><div className="learning-picker learning-module-picker">{[...moduleIds].sort((a,b) => draft.modules[a].order - draft.modules[b].order).map((id) => { const module = draft.modules[id]; return <div className={`learning-module-option ${selectedModule === id ? "selected" : ""}`} key={id}><button type="button" onClick={() => setSelectedModule(id)}><strong>{module.label}</strong><small>{module.enabled ? "Ativo" : "Oculto"}</small></button><label className="learning-mini-switch" aria-label={`Ativar ${module.label}`}><input type="checkbox" checked={module.enabled} onChange={(event) => { if (!event.target.checked) { const dependent = moduleIds.filter((other) => draft.modules[other].enabled && draft.modules[other].dependencies.includes(id)); if (dependent.length && !window.confirm(`${dependent.map((other) => draft.modules[other].label).join(", ")} dependem deste módulo. Desativar mesmo assim?`)) return; } modulePatch(id,{ enabled: event.target.checked }); }} /><span aria-hidden="true" /></label></div>; })}</div>
      <div className="learning-detail"><span className="section-eyebrow">EDITAR MÓDULO</span><h3>{currentModule.label}</h3><div className="learning-management-grid"><label>Nome na navegação<input aria-label={`Renomear ${selectedModule}`} value={currentModule.label} onChange={(event) => modulePatch(selectedModule, { label: event.target.value })} /></label><label>Ícone<select value={currentModule.icon} onChange={(event) => modulePatch(selectedModule, { icon: event.target.value })}><option value={selectedModule}>Padrão</option>{["House","CalendarDays","BookOpen","Target","Sparkles","NotebookPen","ListChecks","ScrollText","ClipboardCheck","Timer","Trophy","Gift","FolderKanban","Clock3"].map((icon) => <option value={icon} key={icon}>{icon}</option>)}</select></label></div><label>Descrição<input value={currentModule.description} onChange={(event) => modulePatch(selectedModule, { description: event.target.value })} /></label><div className="learning-module-actions"><button type="button" className="button-secondary" onClick={() => moveModule(selectedModule,-1)}>↑ Subir</button><button type="button" className="button-secondary" onClick={() => moveModule(selectedModule,1)}>↓ Descer</button></div>{currentModule.dependencies.length > 0 && <p>Depende de: {currentModule.dependencies.map((id) => draft.modules[id].label).join(", ")}</p>}</div></div>
      <details className="learning-advanced"><summary>Opções adicionais de módulos</summary><div className="learning-management-body"><div className="learning-inline-add"><select aria-label="Tipo de módulo para adicionar" value={draft.modules[newModule].enabled ? moduleIds.find((id) => !draft.modules[id].enabled) ?? "" : newModule} onChange={(event) => setNewModule(event.target.value as ModuleId)}>{moduleIds.filter((id) => !draft.modules[id].enabled).map((id) => <option key={id} value={id}>{draft.modules[id].label}</option>)}</select><button type="button" className="button-secondary" disabled={!moduleIds.some((id) => !draft.modules[id].enabled)} onClick={() => { const id = draft.modules[newModule].enabled ? moduleIds.find((item) => !draft.modules[item].enabled) : newModule; if (id) { modulePatch(id, { enabled: true }); setSelectedModule(id); } }}>Adicionar módulo suportado</button></div><button type="button" className="button-secondary" onClick={() => { if (!window.confirm("Restaurar os módulos padrão deste modelo?")) return; const restored = createGoalConfig(draft.mode, draft.templateId, draft.id, draft.identification.name, templates); patch({ modules: restored.modules }); }}>Restaurar configuração do modelo</button></div></details>
    </div>}
    {section === "terms" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">05 · LINGUAGEM</span><h3>Nomenclaturas</h3><p>Mude os nomes exibidos na interface. O histórico e as regras de cálculo permanecem vinculados aos mesmos dados.</p></div><div className="learning-management-body learning-management-grid">{(Object.keys(draft.terms) as (keyof LearningGoalConfig["terms"])[]).map((key) => <label key={key}>{({ goal:"Objetivo",area:"Área",topic:"Conteúdo",session:"Sessão",assessment:"Avaliação",completion:"Conclusão" })[key]}<input value={draft.terms[key]} onChange={(event) => patch({ terms: { ...draft.terms, [key]: event.target.value } })} /></label>)}</div></div>}
    {section === "metrics" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">06 · RESULTADOS</span><h3>Metas e avaliações</h3><p>Defina como acompanhar os resultados desta jornada.</p></div><details className="learning-advanced"><summary>Configuração {draft.mode === "prova" ? "da prova" : "da habilidade"}</summary><GoalSpecificSettings config={draft} onChange={(settings) => patch({ settings })} /></details><h4>Indicadores <small>{draft.metrics.length}</small></h4><div className="learning-editor-layout"><div className="learning-picker">{draft.metrics.map((metric) => <button type="button" key={metric.id} className={currentMetric?.id === metric.id ? "selected" : ""} onClick={() => setSelectedMetricId(metric.id)}><strong>{metric.label}</strong><small>{metric.kind === "quantitative" ? "Quantitativo" : "Qualitativo"} · {metric.source.kind === "manual" ? "Manual" : "Automático"}</small></button>)}</div><div className="learning-detail">{currentMetric ? <MetricConfigurationEditor key={currentMetric.id} metric={currentMetric} onChange={(next) => metricPatch(currentMetric.id, next)} onRemove={() => { patch({ metrics: draft.metrics.filter((item) => item.id !== currentMetric.id) }); setSelectedMetricId(""); }} /> : <div className="learning-empty">Adicione um indicador para acompanhar sua evolução.</div>}</div></div><div className="learning-inline-add"><input aria-label="Novo indicador" placeholder="Nome do novo indicador" value={newMetric} onChange={(event) => setNewMetric(event.target.value)} /><button type="button" className="button-secondary" disabled={!newMetric.trim()} onClick={() => { const id = crypto.randomUUID(); patch({ metrics: [...draft.metrics, { id, kind: "quantitative", label: newMetric.trim(), unit: "unidades", direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } }] }); setSelectedMetricId(id); setNewMetric(""); }}>Adicionar indicador</button></div><p>Indicadores automáticos exigem dados compatíveis. Indicadores manuais mudam quando você registra um valor.</p></div>}
    {section === "appearance" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">07 · IDENTIDADE</span><h3>Personalização</h3><p>Ajuste a identificação visual e as datas desta jornada.</p></div><div className="learning-management-body learning-management-grid"><label>Ícone<input value={draft.icon} onChange={(event) => patch({ icon: event.target.value })} /></label><label>Cor<input type="color" value={draft.color} onChange={(event) => patch({ color: event.target.value })} /></label><label>Início<input type="date" value={draft.start} onChange={(event) => patch({ start: event.target.value })} /></label><label>Prazo<input type="date" value={draft.deadline} onChange={(event) => patch({ deadline: event.target.value })} /></label></div></div>}
    {section === "data" && <div className="learning-management-panel"><div className="learning-panel-head"><span className="section-eyebrow">08 · SEGURANÇA</span><h3>Gerenciamento de dados</h3><p>Guarde ou restaure os registros do objetivo selecionado.</p></div><div className="learning-management-body"><p>Backup deste objetivo. A importação substitui os dados deste objetivo depois de sua confirmação.</p><div className="button-row"><button type="button" className="button-secondary" onClick={exportData}>Exportar dados</button><label className="button-secondary">Importar backup<input type="file" accept="application/json,.json" onChange={async (event) => { const file = event.target.files?.[0]; if (!file) return; try { const parsed: unknown = JSON.parse(await file.text()); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw Error(); if (!window.confirm("Substituir os dados deste objetivo pelo backup selecionado?")) return; onImport(parsed as Record<string, unknown>); setFileError(""); } catch { setFileError("Não foi possível ler este backup."); } event.target.value = ""; }} /></label></div>{fileError && <p role="alert">{fileError}</p>}</div></div>}
    {(changed || message || saving || saveError) && <div className="learning-management-footer">{(message || saving || saveError) && <p role={saveError && !saving ? "alert" : "status"} className="learning-management-message">{saving ? "Salvando configuração…" : saveError || message}</p>}{saveError && !saving && <button type="button" className="button-secondary" onClick={() => { setMessage("Configuração enviada para salvar."); onRetrySave(); }}>Tentar salvar novamente</button>}{changed && <><button type="button" className="button-secondary" onClick={() => { setDraft(structuredClone(config)); setPillarDraft(structuredClone(data.pillarsData)); setTopicDraft(structuredClone(data.topics)); setMessage(""); }}>Descartar</button><button type="button" className="button-primary" onClick={save}>Salvar configuração</button></>}</div>}
    {!isEnem && <p className="learning-management-note">O método EVEREST e suas regras de progressão permanecem iguais em qualquer modalidade.</p>}
  </section>;
}
