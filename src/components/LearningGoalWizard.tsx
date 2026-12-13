import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, Clock3, Mountain, Plus, Trash2 } from "lucide-react";
import { Brand } from "./Brand";
import { capacity, newStudyPlan, plannedHoursSeries, weekdays, type Plan } from "../utils/journey";
import { displayDate } from "../utils/dates";
import { createGoalConfig, templateCatalog, validateGoalConfig, type LearningGoalConfig, type LearningTemplate } from "../utils/learningGoals";
import { parseKnowledgeImport } from "../utils/knowledgeImport";
import { SUBJECTS_PILLARS_DATA, type SubjectInfo } from "../data/subjectPillarsData";
import { initialStudyTopics } from "../utils/initialStudyData";
import type { StudyArea, StudyTopic } from "../types";
import "./learning-goal-wizard.css";

type Props = {
  templates: LearningTemplate[];
  onCancel: () => void;
  onCreate: (config: LearningGoalConfig, plan: Plan, pillars: SubjectInfo[], topics: StudyTopic[]) => void;
  profileName?: string;
};

const steps = ["Modalidade", "Modelo", "Sua meta", "Escalada", "Projeção"];
const shortDays = [1, 2, 3, 4, 5, 6, 0];
const defaultWizardPlan = (mode: Plan["mode"]): Plan => {
  const plan = newStudyPlan();
  const deadline = new Date(`${plan.start}T12:00:00Z`);
  deadline.setUTCFullYear(deadline.getUTCFullYear() + 1);
  return { ...plan, mode, end: deadline.toISOString().slice(0, 10), minutes: [0, 60, 60, 60, 60, 60, 0] };
};
const blankLevels = () => Array.from({ length: 10 }, (_, index) => ({ level: index + 1, title: `Pilar ${index + 1}`, desc: "", sublevels: [] as string[] }));
const slug = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "area";
const uniqueId = (value: string) => `${slug(value)}-${crypto.randomUUID().slice(0, 8)}`;
const makeSubject = (name: string, area: string): SubjectInfo => ({ id: uniqueId(name), name, area: area as StudyArea, iconName: "BookOpen", levels: blankLevels() });
const isEnem = (template: LearningTemplate) => template.id === "enem" && template.mode === "prova";
const copyEnem = () => SUBJECTS_PILLARS_DATA.map((subject) => ({ ...subject, levels: subject.levels.map((level) => ({ ...level, sublevels: [...level.sublevels] })) }));
const copyEnemTopics = () => initialStudyTopics.map((topic) => ({ ...topic, status: "Pendente" as const, level: 1, lastStudyDate: undefined, nextReviewDate: undefined, questionsSolved: undefined, questionsCorrect: undefined, feynmanExplanation: undefined, sublevels: topic.sublevels ? [...topic.sublevels] : undefined }));

export function LearningGoalWizard({ templates, onCancel, onCreate, profileName }: Props) {
  const choices = templates.length ? templates : [...templateCatalog];
  const [step, setStep] = useState(0);
  const progressRef = useRef<HTMLElement>(null);
  const [mode, setMode] = useState<LearningTemplate["mode"] | null>(null);
  const [selected, setSelected] = useState<LearningTemplate | null>(null);
  const [config, setConfig] = useState<LearningGoalConfig | null>(null);
  const [plan, setPlan] = useState<Plan>(() => defaultWizardPlan("prova"));
  const [pillars, setPillars] = useState<SubjectInfo[]>([]);
  const [topics, setTopics] = useState<StudyTopic[]>([]);
  const [activeSubject, setActiveSubject] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newContent, setNewContent] = useState<Record<string, string>>({});
  const [newTopic, setNewTopic] = useState("");
  const [bulkText, setBulkText] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [error, setError] = useState("");
  const availableModes = [...new Set(choices.map((item) => item.mode))];
  const selectedSubject = pillars.find((item) => item.id === activeSubject) ?? pillars[0];
  const availableAreas = config?.areas ?? [];
  const selectedArea = selectedSubject?.area ?? availableAreas[0]?.label ?? "Geral";

  const patchConfig = (patch: Partial<LearningGoalConfig>) => setConfig((current) => current ? { ...current, ...patch } : current);
  const patchIdentity = (patch: Partial<LearningGoalConfig["identification"]>) => setConfig((current) => current ? { ...current, identification: { ...current.identification, ...patch } } : current);
  const patchPlan = (patch: Partial<Plan>) => setPlan((current) => ({ ...current, ...patch }));
  const patchSubject = (id: string, change: (subject: SubjectInfo) => SubjectInfo) => setPillars((current) => current.map((subject) => subject.id === id ? change(subject) : subject));
  const patchLevel = (subjectId: string, levelNumber: number, patch: Partial<SubjectInfo["levels"][number]>) => patchSubject(subjectId, (subject) => ({ ...subject, levels: subject.levels.map((level) => level.level === levelNumber ? { ...level, ...patch } : level) }));

  function chooseTemplate(template: LearningTemplate) {
    const id = config?.id ?? crypto.randomUUID();
    const defaultPlan = defaultWizardPlan(template.mode);
    const base = createGoalConfig(template.mode, template.id, id, template.label, choices);
    const next = { ...base, identification: { ...base.identification, name: "" }, start: defaultPlan.start, deadline: defaultPlan.end,
      settings: base.settings.kind === "exam" ? { ...base.settings, date: defaultPlan.end } : base.settings,
      modules: template.mode === "habilidade" ? { ...base.modules,
        essays: { ...base.modules.essays, enabled: false }, mocks: { ...base.modules.mocks, enabled: true },
      } : base.modules };
    setSelected(template);
    setConfig(next);
    setPlan(defaultPlan);
    const nextPillars = isEnem(template) ? copyEnem() : template.pillars?.length
      ? template.pillars.map((subject) => ({ ...subject, id: crypto.randomUUID(), levels: subject.levels.map((level) => ({ ...level, sublevels: [...level.sublevels] })) }))
      : next.areas.map((area) => makeSubject(area.label, area.label));
    setPillars(nextPillars);
    setTopics(isEnem(template) ? copyEnemTopics() : (template.topics ?? []).map((topic) => ({
      id: crypto.randomUUID(), name: topic.name, subjectName: topic.subjectName,
      area: topic.area, incidence: topic.incidence, level: topic.level,
      complexity: topic.complexity, sublevels: topic.sublevels ? [...topic.sublevels] : undefined,
      status: "Pendente" as const, notes: "",
    })));
    setActiveSubject(nextPillars[0]?.id ?? "");
    setError("");
  }

  function addArea() {
    if (!config || !newArea.trim()) return;
    const label = newArea.trim();
    if (config.areas.some((area) => area.label.toLocaleLowerCase() === label.toLocaleLowerCase())) { setError("Esta área já existe."); return; }
    const area = { id: uniqueId(label), label, weight: 1 };
    const subject = makeSubject(label, label);
    patchConfig({ areas: [...config.areas, area] });
    setPillars((current) => [...current, subject]);
    setActiveSubject(subject.id);
    setNewArea("");
    setError("");
  }

  function renameArea(id: string, label: string) {
    if (!config) return;
    const old = config.areas.find((area) => area.id === id);
    if (!old) return;
    patchConfig({ areas: config.areas.map((area) => area.id === id ? { ...area, label } : area) });
    setPillars((current) => current.map((subject) => subject.area === old.label ? { ...subject, area: label as StudyArea } : subject));
    setTopics((current) => current.map((topic) => topic.area === old.label ? { ...topic, area: label as StudyArea } : topic));
  }

  function removeArea(id: string) {
    if (!config || config.areas.length <= 1) return;
    const old = config.areas.find((area) => area.id === id);
    if (!old) return;
    patchConfig({ areas: config.areas.filter((area) => area.id !== id) });
    setPillars((current) => current.filter((subject) => subject.area !== old.label));
    setTopics((current) => current.filter((topic) => topic.area !== old.label));
    setActiveSubject("");
  }

  function addSubject() {
    if (!newSubject.trim()) return;
    const subject = makeSubject(newSubject.trim(), selectedArea);
    setPillars((current) => [...current, subject]);
    setActiveSubject(subject.id);
    setNewSubject("");
  }

  function addTopic() {
    if (!newTopic.trim()) return;
    const topic: StudyTopic = { id: crypto.randomUUID(), name: newTopic.trim(), subjectName: selectedSubject?.name ?? selectedArea, area: selectedArea as StudyArea, incidence: "Média", status: "Pendente", level: 1, complexity: 1, prerequisites: [], sublevels: [] };
    setTopics((current) => [...current, topic]);
    setNewTopic("");
  }

  function patchTopic(id: string, patch: Partial<StudyTopic> & { competences?: string[] }) {
    setTopics((current) => current.map((topic) => topic.id === id ? { ...topic, ...patch } : topic));
  }

  function importKnowledge() {
    if (!config) return;
    try {
      const parsed = parseKnowledgeImport(bulkText);
      const imported = parsed.subjects.map((subject) => ({
        ...makeSubject(subject.name, subject.area),
        levels: blankLevels().map((level) => ({ ...level, ...subject.levels.find((item) => item.level === level.level) })),
      }));
      patchConfig({ areas: parsed.areas.map((label) => ({ id: uniqueId(label), label, weight: 1 })) });
      setPillars(imported);
      setTopics([]);
      setActiveSubject(imported[0]?.id ?? "");
      setBulkText("");
      setError("");
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Não foi possível importar a estrutura.");
    }
  }

  function validateStep(): string | null {
    if (step === 0 && !mode) return "Escolha uma modalidade.";
    if (step === 1 && !selected) return "Escolha um modelo.";
    if (step === 2) {
      if (!config?.identification.name.trim()) return "Dê um nome à sua meta.";
      if (!plan.start || !plan.end || plan.end < plan.start) return "Defina um início e um prazo válidos.";
      if (!plan.minutes.some((value) => value > 0)) return "Selecione pelo menos um dia de estudo.";
    }
    if (step === 3 && (!config?.areas.length || config.areas.some((area) => !area.label.trim()) || pillars.some((subject) => !subject.name.trim()))) return "Revise os nomes das áreas e matérias.";
    if (step === 4 && (!config || !validateGoalConfig(config, choices))) return "Revise a configuração da meta antes de criar.";
    return null;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = validateStep();
    if (message) { setError(message); return; }
    setError("");
    if (step < steps.length - 1) { setStep(step + 1); return; }
    if (!config) return;
    const finalConfig: LearningGoalConfig = {
      ...config,
      identification: { ...config.identification, name: config.identification.name.trim(), description: config.identification.description.trim() },
      areas: config.areas.map((area) => ({ ...area, label: area.label.trim() })),
    };
    onCreate(finalConfig, plan, pillars, topics);
  }

  const projected = plan.end >= plan.start ? capacity(plan, plan.start) : { days: 0, studyDays: 0, week: 0, minutes: 0 };
  const activeDays = plan.minutes.filter(Boolean).length;
  const averageMinutes = activeDays ? plan.minutes.reduce((sum, value) => sum + value, 0) / activeDays : 0;
  const contentCount = new Set([
    ...pillars.flatMap((subject) => subject.levels.flatMap((level) => level.sublevels.map((name) => `${subject.name}:${name}`))),
    ...topics.map((topic) => `${topic.subjectName}:${topic.name}`),
  ]).size;
  const projectedSeries = plan.end >= plan.start ? plannedHoursSeries(plan, plan.start) : [];
  const projectedHours = projected.minutes / 60;

  useEffect(() => {
    const progress = progressRef.current;
    const current = progress?.querySelector<HTMLElement>('[aria-current="step"]');
    if (progress && current) progress.scrollTo({ left: current.offsetLeft - (progress.clientWidth - current.offsetWidth) / 2,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }, [step]);

  return <div className="learning-goal-wizard" style={{ "--goal-accent": config?.color || "#ed1c2e" } as CSSProperties}>
    <header className="lgw-hero"><Brand /><span>UMA NOVA ASCENSÃO</span><h1>{profileName ? `${profileName}, qual é a próxima conquista?` : "Crie sua próxima conquista."}</h1><p>Escolha o destino. A montanha ganha forma conforme você aprende.</p></header>
    <form className="lgw-panel" onSubmit={submit} noValidate>
      <nav className="lgw-progress" ref={progressRef} aria-label="Etapas da criação">{steps.map((label, index) => <button key={label} type="button" aria-current={step === index ? "step" : undefined} disabled={index > step} onClick={() => { setStep(index); setError(""); }}><span>{index < step ? <Check size={15} /> : index + 1}</span><small>{label}</small></button>)}</nav>
      <div className="lgw-heading"><span>ETAPA {step + 1} DE {steps.length}</span><h2>{steps[step]}</h2></div>

      {step === 0 && <div className="lgw-cards">{availableModes.map((item) => <button className="lgw-choice" type="button" key={item} aria-pressed={mode === item} onClick={() => { if (mode !== item) { setMode(item); setSelected(null); setConfig(null); setPillars([]); setTopics([]); } }}><strong>{item === "prova" ? "Preparação para prova" : "Dominar uma habilidade"}</strong><small>{item === "prova" ? "Organize conteúdos e acompanhe resultados de avaliações." : "Evolua por conteúdos, prática e evidências de domínio."}</small></button>)}</div>}

      {step === 1 && <div className="lgw-cards">{choices.filter((item) => item.mode === mode).map((template) => <button className="lgw-choice" type="button" key={template.id} aria-pressed={selected?.id === template.id} onClick={() => chooseTemplate(template)}><strong>{template.label}</strong><small>{isEnem(template) ? "Catálogo ENEM disponível para edição" : "Estrutura inicial editável, sem programa oficial presumido"}</small></button>)}</div>}

      {step === 2 && config && <div className="lgw-fields">
        <p className="lgw-field-intro lgw-wide">Dê um nome à conquista e defina quando começa. O prazo mostra quanto tempo você tem para chegar ao topo.</p>
        <label className="lgw-wide">Nome da meta<input required maxLength={90} value={config.identification.name} onChange={(event) => patchIdentity({ name: event.target.value })} placeholder={mode === "habilidade" ? "Ex.: Aprender a tocar violino" : "Ex.: Aprovação em Medicina"} /></label>
        <fieldset className="lgw-wide lgw-period"><legend><CalendarDays size={18} /> Período da jornada</legend><div><label>Início<input type="date" required value={plan.start} onChange={(event) => { patchPlan({ start: event.target.value }); patchConfig({ start: event.target.value }); }} /></label><label>Prazo da conquista<input type="date" required min={plan.start} value={plan.end} onChange={(event) => { patchPlan({ end: event.target.value }); patchConfig({ deadline: event.target.value, ...(config.settings.kind === "exam" ? { settings: { ...config.settings, date: event.target.value } } : {}) }); }} /></label></div></fieldset>
        <fieldset className="lgw-wide lgw-schedule"><legend><Clock3 size={18} /> Tempo médio por dia</legend><p>Escolha os dias em que pretende estudar e a média de tempo em cada dia ativo.</p><div className="lgw-days">{shortDays.map((day) => <button key={day} type="button" aria-label={weekdays[day]} aria-pressed={plan.minutes[day] > 0} onClick={() => patchPlan({ minutes: plan.minutes.map((value, index) => index === day ? value > 0 ? 0 : dailyMinutes : value) })}>{weekdays[day].slice(0, 3)}</button>)}</div><label>Média por dia ativo<input type="time" value={`${String(Math.floor(dailyMinutes / 60)).padStart(2, "0")}:${String(dailyMinutes % 60).padStart(2, "0")}`} onChange={(event) => { const [hours, minutes] = event.target.value.split(":").map(Number); const value = hours * 60 + minutes; if (value > 0 && value < 1440) { setDailyMinutes(value); patchPlan({ minutes: plan.minutes.map((day) => day > 0 ? value : 0) }); } }} /></label><small>{activeDays} {activeDays === 1 ? "dia ativo" : "dias ativos"} · cerca de {(plan.minutes.reduce((sum, value) => sum + value, 0) / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h por semana</small></fieldset>
      </div>}

      {step === 3 && config && <div className="lgw-knowledge">
        <div className="lgw-climb-intro"><div className="lgw-climb-icon"><Mountain size={42} strokeWidth={1.4} /></div><div><span>SEU MAPA DE ASCENSÃO</span><h3>Uma montanha construída por você.</h3><p>Cada matéria é uma trilha. Organize a trilha em dez pilares, do primeiro passo ao domínio, e distribua os subpilares que vai aprender em cada nível. A validação pelo método de cinco etapas mostra o que já foi conquistado.</p></div></div>
        <details className="lgw-import"><summary>Preencher áreas, matérias, pilares e subpilares de uma vez</summary><p>Cole linhas de uma planilha ou carregue um arquivo CSV/TSV. Cada linha representa um subpilar; repita a matéria e o nível para adicionar outros. A importação substitui a estrutura desta etapa.</p><code>Área | Matéria | Nível | Pilar | Subpilar</code><label className="lgw-file-picker">Escolher arquivo CSV/TSV<input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { setBulkText(await file.text()); setError(""); } catch { setError("Não foi possível ler o arquivo. Tente colar o conteúdo na caixa abaixo."); } } event.target.value = ""; }} /></label><textarea rows={5} aria-label="Importar conhecimento em lote" placeholder={"Música | Violino | 1 | Postura | Segurar o arco\nMúsica | Violino | 1 | Postura | Afinar as cordas\nMúsica | Violino | 2 | Primeiros sons | Tocar cordas soltas"} value={bulkText} onChange={(event) => setBulkText(event.target.value)} /><button type="button" className="lgw-secondary" onClick={importKnowledge}>Importar estrutura</button></details>
        <div className="lgw-area-list">{availableAreas.map((area) => <div key={area.id} className="lgw-area"><label>Área<input value={area.label} onChange={(event) => renameArea(area.id, event.target.value)} /></label><button type="button" aria-label={`Remover área ${area.label}`} disabled={availableAreas.length <= 1} onClick={() => removeArea(area.id)}><Trash2 size={16} /></button></div>)}</div>
        <div className="lgw-inline"><input aria-label="Nova área" placeholder="Nova área" value={newArea} onChange={(event) => setNewArea(event.target.value)} /><button type="button" onClick={addArea}><Plus size={16} /> Área</button></div>
        <div className="lgw-knowledge-columns"><aside className="lgw-subjects"><h3>Matérias</h3>{pillars.map((subject) => <button type="button" key={subject.id} aria-current={selectedSubject?.id === subject.id ? "true" : undefined} onClick={() => setActiveSubject(subject.id)}>{subject.name}<small>{subject.area}</small></button>)}<div className="lgw-inline"><input aria-label="Nova matéria" placeholder="Nova matéria" value={newSubject} onChange={(event) => setNewSubject(event.target.value)} /><button type="button" onClick={addSubject}><Plus size={16} /></button></div></aside>
          <section className="lgw-subject-editor">{selectedSubject && <><div className="lgw-fields"><label>Matéria<input value={selectedSubject.name} onChange={(event) => { const name = event.target.value; patchSubject(selectedSubject.id, (subject) => ({ ...subject, name })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, subjectName: name } : topic)); }} /></label><label>Área<select value={selectedSubject.area} onChange={(event) => { const area = event.target.value as StudyArea; patchSubject(selectedSubject.id, (subject) => ({ ...subject, area })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, area } : topic)); }}>{availableAreas.map((area) => <option key={area.id} value={area.label}>{area.label}</option>)}</select></label></div><div className="lgw-levels">{selectedSubject.levels.map((level) => <details key={level.level}><summary>Nível {level.level} · {level.title}</summary><div className="lgw-fields"><label>Título do pilar<input value={level.title} onChange={(event) => patchLevel(selectedSubject.id, level.level, { title: event.target.value })} /></label><label>Descrição<input value={level.desc} onChange={(event) => patchLevel(selectedSubject.id, level.level, { desc: event.target.value })} /></label></div><div className="lgw-chips">{level.sublevels.map((content, index) => <span key={index}><input aria-label={`Subpilar ${index + 1} do nível ${level.level}`} value={content} onChange={(event) => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.map((entry, at) => at === index ? event.target.value : entry) })} /><button type="button" aria-label={`Remover ${content}`} onClick={() => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.filter((_, at) => at !== index) })}>×</button></span>)}</div><div className="lgw-inline"><input aria-label={`Novo conteúdo do nível ${level.level}`} placeholder="Novo conteúdo ou subpilar" value={newContent[`${selectedSubject.id}:${level.level}`] ?? ""} onChange={(event) => setNewContent((current) => ({ ...current, [`${selectedSubject.id}:${level.level}`]: event.target.value }))} /><button type="button" onClick={() => { const key = `${selectedSubject.id}:${level.level}`; const value = newContent[key]?.trim(); if (!value) return; patchLevel(selectedSubject.id, level.level, { sublevels: [...level.sublevels, value] }); setNewContent((current) => ({ ...current, [key]: "" })); }}><Plus size={16} /> Adicionar</button></div></details>)}</div><button className="lgw-text-button" type="button" onClick={() => { setPillars((current) => current.filter((subject) => subject.id !== selectedSubject.id)); setTopics((current) => current.filter((topic) => topic.subjectName !== selectedSubject.name)); setActiveSubject(""); }}>Remover matéria</button></>}</section></div>
        <section className="lgw-topic-editor"><h3>Conteúdos para acompanhar</h3><p>Opcional. O método PAC pode iniciar a partir dos subpilares acima.</p><div className="lgw-inline"><input aria-label="Novo conteúdo para acompanhar" placeholder="Nome do conteúdo" value={newTopic} onChange={(event) => setNewTopic(event.target.value)} /><button type="button" onClick={addTopic}><Plus size={16} /> Conteúdo</button></div>{topics.filter((topic) => topic.subjectName === selectedSubject?.name).map((topic) => { const competences = (topic as StudyTopic & { competences?: string[] }).competences ?? []; return <div className="lgw-topic" key={topic.id}><input aria-label="Nome do conteúdo" value={topic.name} onChange={(event) => patchTopic(topic.id, { name: event.target.value })} /><label>Complexidade<select value={topic.complexity ?? 1} onChange={(event) => patchTopic(topic.id, { complexity: Number(event.target.value) })}>{Array.from({ length: 10 }, (_, index) => <option key={index} value={index + 1}>Nível {index + 1}</option>)}</select></label><label className="lgw-wide">Competências<textarea rows={2} aria-label={`Competências de ${topic.name}`} placeholder="Uma competência por linha" value={competences.join("\n")} onChange={(event) => patchTopic(topic.id, { competences: event.target.value.split("\n").map((value) => value.trim()).filter(Boolean) })} /></label><button type="button" aria-label={`Remover ${topic.name}`} onClick={() => setTopics((current) => current.filter((entry) => entry.id !== topic.id))}><Trash2 size={16} /></button></div>; })}</section>
      </div>}

      {step === 4 && config && <section className="lgw-projection" aria-label="Projeção da jornada">
        <div className="lgw-projection-head"><div><span>PRÓXIMA CONQUISTA</span><h3>Olá, {profileName?.trim() || "explorador"}.<br /><em>O topo está à sua frente.</em></h3><p>Entre {displayDate(plan.start)} e {displayDate(plan.end)}, esta é a capacidade estimada do seu plano. Você pode ajustar módulos, metas e indicadores em Usuário depois de criar a jornada.</p></div><Mountain size={62} strokeWidth={1.15} aria-hidden="true" /></div>
        <div className="lgw-projection-stats"><div><small>Até sua conquista</small><strong>{projected.days.toLocaleString("pt-BR")}</strong><span>dias no percurso</span></div><div><small>Tempo disponível</small><strong>{projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong><span>horas planejadas</span></div><div><small>Média por dia ativo</small><strong>{(averageMinutes / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong><span>horas por dia</span></div><div><small>Para dominar</small><strong>{contentCount}</strong><span>conteúdos e subpilares</span></div></div>
        <div className="lgw-projection-chart"><div><span>CAPACIDADE ACUMULADA</span><strong>{projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h</strong></div><svg viewBox="0 0 620 170" role="img" aria-label={`Projeção de ${projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} horas até ${displayDate(plan.end)}`} preserveAspectRatio="none"><defs><linearGradient id="lgw-hours-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#ed1c2e" stopOpacity=".64" /><stop offset="1" stopColor="#ed1c2e" stopOpacity=".02" /></linearGradient></defs><path d={`M 0 145 L ${projectedSeries.map((row, index) => `${Math.round(index * 620 / Math.max(1, projectedSeries.length - 1))} ${Math.round(140 - row.hours / Math.max(1, projectedHours) * 116)}`).join(" L ")} L 620 145 Z`} fill="url(#lgw-hours-fill)" /><polyline points={projectedSeries.map((row, index) => `${Math.round(index * 620 / Math.max(1, projectedSeries.length - 1))},${Math.round(140 - row.hours / Math.max(1, projectedHours) * 116)}`).join(" ")} fill="none" stroke="#ff3047" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg><div className="lgw-chart-axis"><span>{displayDate(plan.start)}</span><span>{displayDate(plan.end)}</span></div></div>
        <p className="lgw-projection-note">Estimativa baseada nos dias escolhidos e na média diária. O progresso real aparecerá conforme você validar conteúdos pelo método e registrar simulados.</p>
      </section>}

      {error && <p className="lgw-error" role="alert">{error}</p>}
      <footer className="lgw-actions"><button type="button" className="lgw-secondary" onClick={step === 0 ? onCancel : () => { setStep(step - 1); setError(""); }}><ArrowLeft size={17} /> {step === 0 ? "Cancelar" : "Voltar"}</button><button type="submit" className="lgw-primary">{step === steps.length - 1 ? "Começar jornada" : "Continuar"} {step === steps.length - 1 ? <Check size={17} /> : <ArrowRight size={17} />}</button></footer>
    </form>
  </div>;
}
