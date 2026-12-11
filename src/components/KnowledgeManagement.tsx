import { useState, type Dispatch, type SetStateAction } from "react";
import type { LearningGoalConfig } from "../utils/learningGoals";
import type { SubjectInfo } from "../data/subjectPillarsData";
import type { StudyTopic } from "../types";

type Props = {
  config: LearningGoalConfig;
  pillars: SubjectInfo[];
  topics: StudyTopic[];
  onConfig: (patch: Partial<LearningGoalConfig>) => void;
  onPillars: Dispatch<SetStateAction<SubjectInfo[]>>;
  onTopics: Dispatch<SetStateAction<StudyTopic[]>>;
};
const slug = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "area";
const levels = () => Array.from({ length: 10 }, (_, index) => ({ level: index + 1, title: `Pilar ${index + 1}`, desc: "", sublevels: [] as string[] }));

export function KnowledgeManagement({ config, pillars, topics, onConfig, onPillars, onTopics }: Props) {
  const [tab, setTab] = useState<"areas" | "subjects" | "topics">("areas");
  const [subjectId, setSubjectId] = useState("");
  const [topicId, setTopicId] = useState("");
  const [levelNumber, setLevelNumber] = useState(1);
  const [topicQuery, setTopicQuery] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newMatter, setNewMatter] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newSublevel, setNewSublevel] = useState("");
  const selectedSubject = pillars.find((item) => item.id === subjectId) ?? pillars[0];
  const selectedTopic = topics.find((item) => item.id === topicId);
  const selectedLevel = selectedSubject?.levels.find((item) => item.level === levelNumber);
  const visibleTopics = topics.filter((topic) => `${topic.name} ${topic.subjectName}`.toLocaleLowerCase("pt-BR").includes(topicQuery.toLocaleLowerCase("pt-BR"))).slice(0, 60);
  const renameArea = (id: string, name: string) => {
    const previous = config.areas.find((area) => area.id === id)?.label;
    if (!previous) return;
    onConfig({ areas: config.areas.map((area) => area.id === id ? { ...area, label: name } : area) });
    onPillars((current) => current.map((item) => item.area === previous ? { ...item, area: name } : item));
    onTopics((current) => current.map((item) => item.area === previous ? { ...item, area: name } : item));
  };
  const updateSubject = (id: string, change: (subject: SubjectInfo) => SubjectInfo) => onPillars((current) => current.map((item) => item.id === id ? change(item) : item));
  const updateLevel = (id: string, level: number, patch: Partial<SubjectInfo["levels"][number]>) => updateSubject(id, (subject) => ({ ...subject, levels: subject.levels.map((item) => item.level === level ? { ...item, ...patch } : item) }));
  const updateTopic = (id: string, patch: Partial<StudyTopic & { competences: string[] }>) => onTopics((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  return <div className="knowledge-workspace">
    <div className="learning-subnav" role="tablist" aria-label="Estrutura de conhecimento">
      <button type="button" role="tab" aria-selected={tab === "areas"} onClick={() => setTab("areas")}>Áreas <small>{config.areas.length}</small></button>
      <button type="button" role="tab" aria-selected={tab === "subjects"} onClick={() => setTab("subjects")}>Matérias e pilares <small>{pillars.length}</small></button>
      <button type="button" role="tab" aria-selected={tab === "topics"} onClick={() => setTab("topics")}>Conteúdos <small>{topics.length}</small></button>
    </div>
    {tab === "areas" && <div className="learning-management-body">
      <p>Defina as áreas que organizam seu conhecimento. O peso participa das metas de desempenho.</p>
      <div className="knowledge-area-grid">{config.areas.map((area) => <div className="knowledge-area-card" key={area.id}>
        <div className="knowledge-area-mark" aria-hidden="true" /><label>Nome da área<input value={area.label} aria-label={`Nome da área ${area.label}`} onChange={(event) => renameArea(area.id, event.target.value)} /></label>
        <label>Peso<input type="number" min="0" step="0.1" value={area.weight} onChange={(event) => onConfig({ areas: config.areas.map((item) => item.id === area.id ? { ...item, weight: Number(event.target.value) } : item) })} /></label>
        <small>{pillars.filter((item) => item.area === area.label).length} matérias · {topics.filter((item) => item.area === area.label).length} conteúdos</small>
        <button type="button" className="button-secondary" disabled={config.areas.length <= 1 || pillars.some((item) => item.area === area.label) || topics.some((item) => item.area === area.label)} onClick={() => onConfig({ areas: config.areas.filter((item) => item.id !== area.id) })}>Remover</button>
      </div>)}</div>
      <div className="learning-inline-add"><input aria-label="Nova área" placeholder="Nome da nova área" value={newArea} onChange={(event) => setNewArea(event.target.value)} /><button type="button" className="button-secondary" disabled={!newArea.trim()} onClick={() => { const name = newArea.trim(); onConfig({ areas: [...config.areas, { id: `${slug(name)}-${crypto.randomUUID().slice(0, 6)}`, label: name, weight: 1 }] }); setNewArea(""); }}>Adicionar área</button></div>
    </div>}
    {tab === "subjects" && <div className="learning-management-body">
      <p>Selecione uma matéria para editar seus dez pilares e subpilares.</p>
      <div className="learning-inline-add"><input aria-label="Nova matéria" placeholder="Nome da matéria" value={newMatter} onChange={(event) => setNewMatter(event.target.value)} /><select aria-label="Área da nova matéria" id="learning-new-matter-area">{config.areas.map((area) => <option value={area.label} key={area.id}>{area.label}</option>)}</select><button type="button" className="button-secondary" disabled={!newMatter.trim()} onClick={() => { const name = newMatter.trim(); const area = (document.getElementById("learning-new-matter-area") as HTMLSelectElement)?.value || config.areas[0].label; const id = crypto.randomUUID(); onPillars((current) => [...current, { id, name, area, iconName: "BookOpen", levels: levels() }]); setSubjectId(id); setNewMatter(""); }}>Adicionar matéria</button></div>
      <div className="learning-editor-layout"><div className="learning-picker" aria-label="Selecionar matéria">{pillars.map((subject) => <button type="button" key={subject.id} className={selectedSubject?.id === subject.id ? "selected" : ""} onClick={() => { setSubjectId(subject.id); setLevelNumber(1); }}><strong>{subject.name}</strong><small>{subject.area} · {subject.levels.length} pilares</small></button>)}</div>
      {selectedSubject && <div className="learning-detail"><h3>{selectedSubject.name}</h3><div className="learning-management-grid"><label>Nome<input value={selectedSubject.name} onChange={(event) => { const name = event.target.value; updateSubject(selectedSubject.id, (item) => ({ ...item, name })); onTopics((current) => current.map((item) => item.subjectName === selectedSubject.name ? { ...item, subjectName: name } : item)); }} /></label><label>Área<select value={selectedSubject.area} onChange={(event) => { const area = event.target.value; updateSubject(selectedSubject.id, (item) => ({ ...item, area })); onTopics((current) => current.map((item) => item.subjectName === selectedSubject.name ? { ...item, area } : item)); }}>{!config.areas.some((area) => area.label === selectedSubject.area) && <option value={selectedSubject.area}>{selectedSubject.area} (histórico)</option>}{config.areas.map((area) => <option key={area.id} value={area.label}>{area.label}</option>)}</select></label></div>
        <div className="knowledge-levels" aria-label="Pilares">{selectedSubject.levels.map((level) => <button type="button" key={level.level} className={level.level === levelNumber ? "selected" : ""} onClick={() => { setLevelNumber(level.level); setNewSublevel(""); }} title={level.title}>{String(level.level).padStart(2,"0")}</button>)}</div>
        {selectedLevel && <div className="knowledge-level-editor"><strong>Pilar {selectedLevel.level}</strong><div className="learning-management-grid"><label>Título<input value={selectedLevel.title} onChange={(event) => updateLevel(selectedSubject.id, selectedLevel.level, { title: event.target.value })} /></label><label>Descrição<input value={selectedLevel.desc} onChange={(event) => updateLevel(selectedSubject.id, selectedLevel.level, { desc: event.target.value })} /></label></div><h4>Subpilares</h4>{selectedLevel.sublevels.map((sublevel, index) => <div className="learning-inline-add" key={`${index}:${sublevel}`}><input aria-label={`Subpilar ${index + 1}`} value={sublevel} onChange={(event) => updateLevel(selectedSubject.id, selectedLevel.level, { sublevels: selectedLevel.sublevels.map((item, at) => at === index ? event.target.value : item) })} /><button type="button" className="button-secondary" onClick={() => updateLevel(selectedSubject.id, selectedLevel.level, { sublevels: selectedLevel.sublevels.filter((_, at) => at !== index) })}>Remover</button></div>)}<div className="learning-inline-add"><input aria-label={`Novo subpilar de ${selectedLevel.title}`} placeholder="Novo subpilar" value={newSublevel} onChange={(event) => setNewSublevel(event.target.value)} /><button type="button" className="button-secondary" disabled={!newSublevel.trim()} onClick={() => { updateLevel(selectedSubject.id, selectedLevel.level, { sublevels: [...selectedLevel.sublevels, newSublevel.trim()] }); setNewSublevel(""); }}>Adicionar</button></div></div>}
        <button type="button" className="button-secondary" disabled={topics.some((item) => item.subjectName === selectedSubject.name)} onClick={() => onPillars((current) => current.filter((item) => item.id !== selectedSubject.id))}>Remover matéria sem conteúdos</button>
      </div>}</div>
    </div>}
    {tab === "topics" && <div className="learning-management-body">
      <p>Busque e selecione um conteúdo para editar suas competências e complexidade.</p>
      <div className="learning-inline-add"><input aria-label="Novo conteúdo" placeholder="Novo conteúdo" value={newTopic} onChange={(event) => setNewTopic(event.target.value)} /><select aria-label="Matéria do conteúdo" id="learning-new-topic-subject">{pillars.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button type="button" className="button-secondary" disabled={!newTopic.trim() || !pillars.length} onClick={() => { const subjectId = (document.getElementById("learning-new-topic-subject") as HTMLSelectElement)?.value; const subject = pillars.find((item) => item.id === subjectId) ?? pillars[0]; const id = crypto.randomUUID(); onTopics((current) => [...current, { id, name: newTopic.trim(), subjectName: subject.name, area: subject.area, status: "Pendente", incidence: "Média", level: 1, complexity: 1, notes: "", competences: [] }]); setTopicId(id); setTopicQuery(""); setNewTopic(""); }}>Adicionar conteúdo</button></div>
      <div className="learning-editor-layout"><div className="learning-picker"><input aria-label="Buscar conteúdo" value={topicQuery} onChange={(event) => setTopicQuery(event.target.value)} placeholder={`Buscar em ${topics.length} conteúdos`} /><small>Exibindo {visibleTopics.length} de {topics.length}</small>{visibleTopics.map((topic) => <button type="button" key={topic.id} className={selectedTopic?.id === topic.id ? "selected" : ""} onClick={() => setTopicId(topic.id)}><strong>{topic.name}</strong><small>{topic.subjectName}</small></button>)}</div>
      <div className="learning-detail">{selectedTopic ? <><h3>{selectedTopic.name}</h3><div className="learning-management-grid"><label>Conteúdo<input value={selectedTopic.name} onChange={(event) => updateTopic(selectedTopic.id, { name: event.target.value })} /></label><label>Complexidade<select value={selectedTopic.complexity ?? 1} onChange={(event) => updateTopic(selectedTopic.id, { complexity: Number(event.target.value) })}>{Array.from({ length: 10 }, (_, index) => <option key={index} value={index + 1}>Nível {index + 1}</option>)}</select></label></div><label>Competências (uma por linha)<textarea rows={3} value={((selectedTopic as StudyTopic & { competences?: string[] }).competences ?? []).join("\n")} onChange={(event) => updateTopic(selectedTopic.id, { competences: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) })} /></label><button type="button" className="button-secondary" disabled={selectedTopic.status !== "Pendente"} onClick={() => { onTopics((current) => current.filter((item) => item.id !== selectedTopic.id)); setTopicId(""); }}>Remover conteúdo pendente</button></> : <div className="learning-empty">Selecione um conteúdo à esquerda para editar.</div>}</div></div>
    </div>}
  </div>;
}
