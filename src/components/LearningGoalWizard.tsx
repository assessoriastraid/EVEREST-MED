import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronLeft, ChevronRight, Clock3, Plus, Trash2 } from "lucide-react";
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

const calendarMonths = Array.from({ length: 12 }, (_, month) => new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, month, 1))));
const calendarDays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];

function GoalDateField({ label, value, min, open, onToggle, onChange, id }: {
  label: string; value: string; min?: string; open: boolean; onToggle: () => void; onChange: (value: string) => void; id: string;
}) {
  const [visibleMonth, setVisibleMonth] = useState(value.slice(0, 7));
  const trigger = useRef<HTMLButtonElement>(null);
  const [year, month] = (visibleMonth || value.slice(0, 7)).split("-").map(Number);
  const monthIndex = (month || 1) - 1;
  const firstWeekday = (new Date(Date.UTC(year, monthIndex, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const shownDate = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));
  const changeMonth = (offset: number) => setVisibleMonth(new Date(Date.UTC(year, monthIndex + offset, 1)).toISOString().slice(0, 7));
  return <div className="lgw-date-field" onKeyDown={(event) => { if (event.key === "Escape" && open) { onToggle(); trigger.current?.focus(); } }}>
    <span>{label}</span>
    <button ref={trigger} type="button" className="lgw-date-trigger" aria-expanded={open} aria-controls={`${id}-calendar`} onClick={() => { if (!open) setVisibleMonth(value.slice(0, 7)); onToggle(); }}>{shownDate}<CalendarDays size={18} aria-hidden="true" /></button>
    {open && <div className="lgw-calendar" id={`${id}-calendar`} aria-label={`Escolher ${label.toLowerCase()}`}>
      <div className="lgw-calendar-nav">
        <button type="button" aria-label="Mês anterior" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
        <select aria-label="Mês" value={monthIndex} onChange={(event) => setVisibleMonth(`${year}-${String(Number(event.target.value) + 1).padStart(2, "0")}`)}>{calendarMonths.map((name, index) => <option key={name} value={index}>{name}</option>)}</select>
        <select aria-label="Ano" value={year} onChange={(event) => setVisibleMonth(`${event.target.value}-${String(month).padStart(2, "0")}`)}>{Array.from({ length: 81 }, (_, index) => 2020 + index).map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <button type="button" aria-label="Próximo mês" onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
      </div>
      <div className="lgw-calendar-weekdays">{calendarDays.map((day) => <span key={day}>{day}</span>)}</div>
      <div className="lgw-calendar-days">{Array.from({ length: firstWeekday }, (_, index) => <span key={`empty-${index}`} />)}{Array.from({ length: daysInMonth }, (_, index) => {
        const day = index + 1;
        const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        return <button type="button" key={day} aria-label={`${day} de ${calendarMonths[monthIndex]} de ${year}`} aria-pressed={date === value} disabled={!!min && date < min} onClick={() => { onChange(date); onToggle(); trigger.current?.focus(); }}>{day}</button>;
      })}</div>
    </div>}
  </div>;
}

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
  const [bulkText, setBulkText] = useState("");
  const [importError, setImportError] = useState("");
  const [importNotice, setImportNotice] = useState("");
  const [knowledgeChoice, setKnowledgeChoice] = useState<"now" | "later" | null>(null);
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [openDate, setOpenDate] = useState<"start" | "end" | null>(null);
  const [error, setError] = useState("");
  const availableModes = [...new Set(choices.map((item) => item.mode))];
  const selectedSubject = pillars.find((item) => item.id === activeSubject) ?? pillars[0];
  const availableAreas = config?.areas ?? [];
  const selectedArea = selectedSubject?.area ?? availableAreas[0]?.label ?? "Geral";

  const patchConfig = (patch: Partial<LearningGoalConfig>) => setConfig((current) => current ? { ...current, ...patch } : current);
  const patchIdentity = (patch: Partial<LearningGoalConfig["identification"]>) => setConfig((current) => current ? { ...current, identification: { ...current.identification, ...patch } } : current);
  const patchPlan = (patch: Partial<Plan>) => setPlan((current) => ({ ...current, ...patch }));
  const updateDailyMinutes = (value: number) => {
    const minutes = Math.max(1, Math.min(1439, value));
    setDailyMinutes(minutes);
    setPlan((current) => ({ ...current, minutes: current.minutes.map((day) => day > 0 ? minutes : 0) }));
  };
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
    setKnowledgeChoice(null);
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
      setImportError("");
      setImportNotice(`${parsed.subjects.length} ${parsed.subjects.length === 1 ? "matéria importada" : "matérias importadas"} · ${parsed.areas.length} ${parsed.areas.length === 1 ? "área" : "áreas"}. Confira a estrutura abaixo.`);
      setError("");
    } catch (issue) {
      setImportNotice("");
      setImportError(issue instanceof Error ? issue.message : "Não foi possível importar a estrutura.");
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
    if (step === 3 && !knowledgeChoice) return "Escolha se quer organizar os pilares agora ou depois.";
    if (step === 3 && knowledgeChoice === "now" && (!config?.areas.length || config.areas.some((area) => !area.label.trim()) || pillars.some((subject) => !subject.name.trim()))) return "Revise os nomes das áreas e matérias.";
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
    onCreate(finalConfig, plan, knowledgeChoice === "later" ? [] : pillars, knowledgeChoice === "later" ? [] : topics);
  }

  const projected = plan.end >= plan.start ? capacity(plan, plan.start) : { days: 0, studyDays: 0, week: 0, minutes: 0 };
  const activeDays = plan.minutes.filter(Boolean).length;
  const averageMinutes = activeDays ? plan.minutes.reduce((sum, value) => sum + value, 0) / activeDays : 0;
  const contentCount = knowledgeChoice === "later" ? 0 : new Set([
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

      {step === 2 && config && <div className="lgw-identity">
        <p className="lgw-field-intro">Dê um nome à sua conquista e escolha quanto tempo poderá dedicar a ela.</p>
        <label className="lgw-name-field">Nome da meta<input required maxLength={90} value={config.identification.name} onChange={(event) => patchIdentity({ name: event.target.value })} placeholder={mode === "habilidade" ? "Ex.: Aprender a tocar violino" : "Ex.: Aprovação em Medicina"} /></label>
        <div className="lgw-plan-grid">
          <section className="lgw-plan-card lgw-period" aria-labelledby="lgw-period-title">
            <div className="lgw-card-head"><span className="lgw-card-icon"><CalendarDays size={21} /></span><div><h3 id="lgw-period-title">Período da jornada</h3><p>Quando começa e quando você quer chegar ao topo.</p></div></div>
            <div className="lgw-date-fields">
              <GoalDateField id="lgw-start" label="Início" value={plan.start} open={openDate === "start"} onToggle={() => setOpenDate((current) => current === "start" ? null : "start")} onChange={(value) => { patchPlan({ start: value }); patchConfig({ start: value }); }} />
              <GoalDateField id="lgw-end" label="Prazo da conquista" min={plan.start} value={plan.end} open={openDate === "end"} onToggle={() => setOpenDate((current) => current === "end" ? null : "end")} onChange={(value) => { patchPlan({ end: value }); patchConfig({ deadline: value, ...(config.settings.kind === "exam" ? { settings: { ...config.settings, date: value } } : {}) }); }} />
            </div>
          </section>
          <section className="lgw-plan-card lgw-schedule" aria-labelledby="lgw-schedule-title">
            <div className="lgw-card-head"><span className="lgw-card-icon"><Clock3 size={21} /></span><div><h3 id="lgw-schedule-title">Seu ritmo</h3><p>Escolha os dias ativos e a média de horas em cada um.</p></div></div>
            <div className="lgw-days" role="group" aria-label="Dias de estudo">{shortDays.map((day) => <button key={day} type="button" aria-label={weekdays[day]} aria-pressed={plan.minutes[day] > 0} onClick={() => patchPlan({ minutes: plan.minutes.map((value, index) => index === day ? value > 0 ? 0 : dailyMinutes : value) })}>{weekdays[day].slice(0, 3)}</button>)}</div>
            <div className="lgw-schedule-footer"><div className="lgw-time-field"><span id="lgw-time-label">Média por dia ativo</span><div className="lgw-time-control" role="group" aria-labelledby="lgw-time-label"><select aria-label="Horas por dia" value={Math.floor(dailyMinutes / 60)} onChange={(event) => updateDailyMinutes(Number(event.target.value) * 60 + dailyMinutes % 60)}>{Array.from({ length: 24 }, (_, hour) => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}</option>)}</select><span>h</span><select aria-label="Minutos por dia" value={dailyMinutes % 60} onChange={(event) => updateDailyMinutes(Math.floor(dailyMinutes / 60) * 60 + Number(event.target.value))}>{Array.from({ length: 60 }, (_, minute) => <option key={minute} value={minute}>{String(minute).padStart(2, "0")}</option>)}</select><span>min</span></div></div><div className="lgw-week-total"><strong>{(plan.minutes.reduce((sum, value) => sum + value, 0) / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h</strong><small>por semana · {activeDays} {activeDays === 1 ? "dia ativo" : "dias ativos"}</small></div></div>
          </section>
        </div>
      </div>}

      {step === 3 && config && <div className="lgw-knowledge">
        <div className="lgw-climb-intro"><span>SEU MAPA DE ASCENSÃO</span><h3>Construa sua escalada.</h3><p>Organize as áreas e matérias da sua jornada. Cada matéria sobe por dez pilares; os subpilares mostram o que você vai dominar em cada nível. Você pode começar agora ou montar essa estrutura na aba Pilares depois.</p></div>
        <div className="lgw-knowledge-choice" role="group" aria-label="Quando adicionar os pilares">
          <button type="button" aria-pressed={knowledgeChoice === "now"} onClick={() => setKnowledgeChoice("now")}><span>01 · COMEÇAR AGORA</span><strong>Adicionar agora</strong><small>Preencha manualmente ou importe tudo de uma vez.</small></button>
          <button type="button" aria-pressed={knowledgeChoice === "later"} onClick={() => setKnowledgeChoice("later")}><span>02 · CONTINUAR DEPOIS</span><strong>Adicionar depois</strong><small>Crie a jornada e organize seus pilares na aba Pilares.</small></button>
        </div>
        {knowledgeChoice === "later" && <p className="lgw-later-note">Sua jornada será criada sem conteúdos. Quando estiver pronto, abra <strong>Pilares</strong> para adicionar matérias e montar os dez níveis.</p>}
        {knowledgeChoice === "now" && <>
        <details className="lgw-import"><summary><span>IMPORTAÇÃO INTELIGENTE</span><strong>Traga sua estrutura de uma vez</strong><small>Cole uma lista organizada ou envie CSV, TSV ou TXT.</small></summary><p>A importação substitui a estrutura sugerida. Use quatro colunas para importar áreas e seus dez pilares de uma vez. Também aceitamos cinco colunas com Matéria, ou duas colunas com área e nível no nome do pilar.</p><code>Área | Nível | Pilar | Subpilar</code><code>Vocabulário 05 - Vocabulário funcional [Tab] Problemas e soluções</code><label className="lgw-file-picker">Escolher arquivo CSV/TSV/TXT<input type="file" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { setBulkText(await file.text()); setImportError(""); setImportNotice(""); } catch { setImportError("Não foi possível ler o arquivo. Tente colar o conteúdo na caixa abaixo."); } } event.target.value = ""; }} /></label><textarea rows={5} aria-label="Importar conhecimento em lote" placeholder={"Área: Violino\n1. Postura\n- Segurar o arco\n- Afinar as cordas"} value={bulkText} onChange={(event) => { setBulkText(event.target.value); setImportError(""); setImportNotice(""); }} />{importError && <p className="lgw-import-feedback lgw-import-error" role="alert">{importError}</p>}{importNotice && <p className="lgw-import-feedback lgw-import-success" role="status">{importNotice}</p>}<button type="button" className="lgw-secondary" onClick={importKnowledge}>Importar estrutura</button></details>
        <div className="lgw-manual"><div className="lgw-manual-head"><span>ESTRUTURA DA MONTANHA</span><h3>Áreas, matérias e pilares</h3><p>Ajuste os dez níveis de cada matéria. Os subpilares podem ser acrescentados aos poucos.</p></div>
        <div className="lgw-area-list"><h4>Áreas <small>{availableAreas.length}</small></h4>{availableAreas.map((area, index) => <div key={area.id} className="lgw-area"><span className="lgw-area-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span><input aria-label={`Nome da área ${index + 1}`} value={area.label} onChange={(event) => renameArea(area.id, event.target.value)} /><button type="button" title={`Remover ${area.label}`} aria-label={`Remover área ${area.label}`} disabled={availableAreas.length <= 1} onClick={() => removeArea(area.id)}><Trash2 size={16} /></button></div>)}</div>
        <div className="lgw-inline"><input aria-label="Nova área" placeholder="Nova área" value={newArea} onChange={(event) => setNewArea(event.target.value)} /><button type="button" onClick={addArea}><Plus size={16} /> Área</button></div>
        <div className="lgw-knowledge-columns"><aside className="lgw-subjects"><h3>Matérias</h3>{pillars.map((subject) => <button type="button" key={subject.id} aria-current={selectedSubject?.id === subject.id ? "true" : undefined} onClick={() => setActiveSubject(subject.id)}>{subject.name}<small>{subject.area}</small></button>)}<div className="lgw-inline"><input aria-label="Nova matéria" placeholder="Nova matéria" value={newSubject} onChange={(event) => setNewSubject(event.target.value)} /><button type="button" onClick={addSubject}><Plus size={16} /></button></div></aside>
          <section className="lgw-subject-editor">{selectedSubject && <><div className="lgw-fields"><label>Matéria<input value={selectedSubject.name} onChange={(event) => { const name = event.target.value; patchSubject(selectedSubject.id, (subject) => ({ ...subject, name })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, subjectName: name } : topic)); }} /></label><label>Área<select value={selectedSubject.area} onChange={(event) => { const area = event.target.value as StudyArea; patchSubject(selectedSubject.id, (subject) => ({ ...subject, area })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, area } : topic)); }}>{availableAreas.map((area) => <option key={area.id} value={area.label}>{area.label}</option>)}</select></label></div><div className="lgw-levels">{selectedSubject.levels.map((level) => <details key={level.level}><summary>Nível {level.level} · {level.title}</summary><div className="lgw-fields"><label>Título do pilar<input value={level.title} onChange={(event) => patchLevel(selectedSubject.id, level.level, { title: event.target.value })} /></label><label>Descrição<input value={level.desc} onChange={(event) => patchLevel(selectedSubject.id, level.level, { desc: event.target.value })} /></label></div><div className="lgw-chips">{level.sublevels.map((content, index) => <span key={index}><input aria-label={`Subpilar ${index + 1} do nível ${level.level}`} value={content} onChange={(event) => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.map((entry, at) => at === index ? event.target.value : entry) })} /><button type="button" aria-label={`Remover ${content}`} onClick={() => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.filter((_, at) => at !== index) })}>×</button></span>)}</div><div className="lgw-inline"><input aria-label={`Novo conteúdo do nível ${level.level}`} placeholder="Novo conteúdo ou subpilar" value={newContent[`${selectedSubject.id}:${level.level}`] ?? ""} onChange={(event) => setNewContent((current) => ({ ...current, [`${selectedSubject.id}:${level.level}`]: event.target.value }))} /><button type="button" onClick={() => { const key = `${selectedSubject.id}:${level.level}`; const value = newContent[key]?.trim(); if (!value) return; patchLevel(selectedSubject.id, level.level, { sublevels: [...level.sublevels, value] }); setNewContent((current) => ({ ...current, [key]: "" })); }}><Plus size={16} /> Adicionar</button></div></details>)}</div><button className="lgw-text-button" type="button" onClick={() => { setPillars((current) => current.filter((subject) => subject.id !== selectedSubject.id)); setTopics((current) => current.filter((topic) => topic.subjectName !== selectedSubject.name)); setActiveSubject(""); }}>Remover matéria</button></>}</section></div>
        </div></>}
      </div>}

      {step === 4 && config && <section className="lgw-projection" aria-label="Projeção da jornada">
        <div className="lgw-projection-head"><div><span>PRÓXIMA CONQUISTA</span><h3>Olá, {profileName?.trim() || "explorador"}.<br /><em>O topo está à sua frente.</em></h3><p>De {displayDate(plan.start)} até {displayDate(plan.end)}, você terá este tempo para avançar. Os conteúdos e os resultados serão acompanhados ao longo da jornada.</p></div></div>
        <div className="lgw-projection-stats"><div><small>Até sua conquista</small><strong>{projected.days.toLocaleString("pt-BR")}</strong><span>dias no percurso</span></div><div><small>Tempo disponível</small><strong>{projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong><span>horas planejadas</span></div><div><small>Média por dia ativo</small><strong>{(averageMinutes / 60).toLocaleString("pt-BR", { maximumFractionDigits: 1 })}</strong><span>horas por dia</span></div><div><small>Para dominar</small><strong>{contentCount || "—"}</strong><span>{contentCount ? "conteúdos e subpilares" : "defina seus conteúdos em Pilares"}</span></div></div>
        <div className="lgw-projection-chart"><div><span>CAPACIDADE ACUMULADA</span><strong>{projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} h</strong></div><svg viewBox="0 0 620 170" role="img" aria-label={`Projeção de ${projectedHours.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} horas até ${displayDate(plan.end)}`} preserveAspectRatio="none"><defs><linearGradient id="lgw-hours-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#d71631" stopOpacity=".62" /><stop offset=".55" stopColor="#850a20" stopOpacity=".25" /><stop offset="1" stopColor="#211016" stopOpacity="0" /></linearGradient></defs><path d={`M 0 145 L ${projectedSeries.map((row, index) => `${Math.round(index * 620 / Math.max(1, projectedSeries.length - 1))} ${Math.round(140 - row.hours / Math.max(1, projectedHours) * 116)}`).join(" L ")} L 620 145 Z`} fill="url(#lgw-hours-fill)" /><polyline points={projectedSeries.map((row, index) => `${Math.round(index * 620 / Math.max(1, projectedSeries.length - 1))},${Math.round(140 - row.hours / Math.max(1, projectedHours) * 116)}`).join(" ")} fill="none" stroke="#e51b32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></svg><div className="lgw-chart-axis"><span>{displayDate(plan.start)}</span><span>{displayDate(plan.end)}</span></div></div>
        <p className="lgw-projection-note">Estimativa baseada nos dias escolhidos e na média diária. O progresso real aparecerá conforme você validar conteúdos pelo método e registrar simulados.</p>
      </section>}

      {error && <p className="lgw-error" role="alert">{error}</p>}
      <footer className="lgw-actions"><button type="button" className="lgw-secondary" onClick={step === 0 ? onCancel : () => { setStep(step - 1); setError(""); }}><ArrowLeft size={17} /> {step === 0 ? "Cancelar" : "Voltar"}</button><button type="submit" className="lgw-primary">{step === steps.length - 1 ? "Começar jornada" : "Continuar"} {step === steps.length - 1 ? <Check size={17} /> : <ArrowRight size={17} />}</button></footer>
    </form>
  </div>;
}
