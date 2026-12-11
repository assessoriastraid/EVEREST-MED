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
  const [open, setOpen] = useState(false);
  const [topicQuery, setTopicQuery] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newMatter, setNewMatter] = useState("");
  const [newTopic, setNewTopic] = useState("");
  const [newSublevel, setNewSublevel] = useState<Record<string, string>>({});
  const renameArea = (id: string, name: string) => {
    const previous = config.areas.find((area) => area.id === id)?.label;
    if (!previous) return;
    onConfig({ areas: config.areas.map((area) => area.id === id ? { ...area, label: name } : area) });
    onPillars((current) => current.map((item) => item.area === previous ? { ...item, area: name } : item));
    onTopics((current) => current.map((item) => item.area === previous ? { ...item, area: name } : item));
  };
  const updateSubject = (id: string, change: (subject: SubjectInfo) => SubjectInfo) => onPillars((current) => current.map((item) => item.id === id ? change(item) : item));
  const updateLevel = (id: string, level: number, patch: Partial<SubjectInfo["levels"][number]>) => updateSubject(id, (subject) => ({ ...subject, levels: subject.levels.map((item) => item.level === level ? { ...item, ...patch } : item) }));
  const visibleTopics = topics.filter((topic) => `${topic.name} ${topic.subjectName}`.toLocaleLowerCase("pt-BR").includes(topicQuery.toLocaleLowerCase("pt-BR"))).slice(0, 40);
  return <details className="learning-management-knowledge" onToggle={(event) => { if (event.target === event.currentTarget) setOpen(event.currentTarget.open); }}><summary>4. Estrutura de conhecimento</summary>{open && <div className="learning-management-body">
    <p>Áreas → matérias → dez pilares → subpilares → conteúdos e competências.</p>
    <h3>Áreas de conhecimento</h3>
    <div className="learning-management-list">{config.areas.map((area) => <div className="learning-management-row" key={area.id}>
      <label>Área<input value={area.label} aria-label={`Nome da área ${area.label}`} onChange={(event) => renameArea(area.id, event.target.value)} /></label>
      <label>Peso<input type="number" min="0" step="0.1" value={area.weight} onChange={(event) => onConfig({ areas: config.areas.map((item) => item.id === area.id ? { ...item, weight: Number(event.target.value) } : item) })} /></label>
      <button type="button" className="button-secondary" disabled={config.areas.length <= 1 || pillars.some((item) => item.area === area.label) || topics.some((item) => item.area === area.label)} onClick={() => onConfig({ areas: config.areas.filter((item) => item.id !== area.id) })}>Remover</button>
    </div>)}</div>
    <div className="button-row"><input aria-label="Nova área" placeholder="Nova área" value={newArea} onChange={(event) => setNewArea(event.target.value)} /><button type="button" className="button-secondary" disabled={!newArea.trim()} onClick={() => { const name = newArea.trim(); onConfig({ areas: [...config.areas, { id: `${slug(name)}-${crypto.randomUUID().slice(0, 6)}`, label: name, weight: 1 }] }); setNewArea(""); }}>Adicionar área</button></div>
    <h3>Matérias, pilares e subpilares</h3>
    <div className="button-row"><input aria-label="Nova matéria" placeholder="Nome da matéria" value={newMatter} onChange={(event) => setNewMatter(event.target.value)} /><select aria-label="Área da nova matéria" id="learning-new-matter-area">{config.areas.map((area) => <option value={area.label} key={area.id}>{area.label}</option>)}</select><button type="button" className="button-secondary" disabled={!newMatter.trim()} onClick={() => { const name = newMatter.trim(); const area = (document.getElementById("learning-new-matter-area") as HTMLSelectElement)?.value || config.areas[0].label; onPillars((current) => [...current, { id: crypto.randomUUID(), name, area, iconName: "BookOpen", levels: levels() }]); setNewMatter(""); }}>Adicionar matéria</button></div>
    <div className="learning-management-list">{pillars.map((subject) => <details key={subject.id}><summary>{subject.name} · {subject.levels.length} pilares</summary><div className="learning-management-body">
      <div className="learning-management-grid"><label>Nome<input value={subject.name} onChange={(event) => { const name = event.target.value; updateSubject(subject.id, (item) => ({ ...item, name })); onTopics((current) => current.map((item) => item.subjectName === subject.name ? { ...item, subjectName: name } : item)); }} /></label><label>Área<select value={subject.area} onChange={(event) => { const area = event.target.value; updateSubject(subject.id, (item) => ({ ...item, area })); onTopics((current) => current.map((item) => item.subjectName === subject.name ? { ...item, area } : item)); }}>{config.areas.map((area) => <option key={area.id} value={area.label}>{area.label}</option>)}</select></label></div>
      {subject.levels.map((level) => <details key={level.level}><summary>Nível {level.level} · {level.title}</summary><div className="learning-management-body"><label>Título do pilar<input value={level.title} onChange={(event) => updateLevel(subject.id, level.level, { title: event.target.value })} /></label><label>Descrição<input value={level.desc} onChange={(event) => updateLevel(subject.id, level.level, { desc: event.target.value })} /></label><div className="learning-management-list">{level.sublevels.map((sublevel, index) => <div className="learning-management-row" key={`${index}:${sublevel}`}><input aria-label={`Subpilar ${index + 1}`} value={sublevel} onChange={(event) => updateLevel(subject.id, level.level, { sublevels: level.sublevels.map((item, at) => at === index ? event.target.value : item) })} /><span>Subpilar</span><button type="button" className="button-secondary" onClick={() => updateLevel(subject.id, level.level, { sublevels: level.sublevels.filter((_, at) => at !== index) })}>Remover</button></div>)}</div><div className="button-row"><input aria-label={`Novo subpilar de ${level.title}`} placeholder="Novo subpilar" value={newSublevel[`${subject.id}:${level.level}`] ?? ""} onChange={(event) => setNewSublevel((current) => ({ ...current, [`${subject.id}:${level.level}`]: event.target.value }))} /><button type="button" className="button-secondary" onClick={() => { const key = `${subject.id}:${level.level}`; const name = newSublevel[key]?.trim(); if (!name) return; updateLevel(subject.id, level.level, { sublevels: [...level.sublevels, name] }); setNewSublevel((current) => ({ ...current, [key]: "" })); }}>Adicionar</button></div></div></details>)}
      <button type="button" className="button-secondary" disabled={topics.some((item) => item.subjectName === subject.name)} onClick={() => onPillars((current) => current.filter((item) => item.id !== subject.id))}>Remover matéria sem conteúdos</button>
    </div></details>)}</div>
    <h3>Conteúdos e competências</h3>
    <label>Buscar conteúdo<input value={topicQuery} onChange={(event) => setTopicQuery(event.target.value)} placeholder={`${topics.length} conteúdos neste objetivo`} /></label><small>Exibindo {visibleTopics.length} de {topics.length} conteúdos. Pesquise pelo nome ou pela matéria.</small>
    <div className="button-row"><input aria-label="Novo conteúdo" placeholder="Novo conteúdo" value={newTopic} onChange={(event) => setNewTopic(event.target.value)} /><select aria-label="Matéria do conteúdo" id="learning-new-topic-subject">{pillars.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button type="button" className="button-secondary" disabled={!newTopic.trim() || !pillars.length} onClick={() => { const name = newTopic.trim(); const subjectId = (document.getElementById("learning-new-topic-subject") as HTMLSelectElement)?.value; const subject = pillars.find((item) => item.id === subjectId) ?? pillars[0]; onTopics((current) => [...current, { id: crypto.randomUUID(), name, subjectName: subject.name, area: subject.area, status: "Pendente", incidence: "Média", level: 1, complexity: 1, notes: "", competences: [] }]); setNewTopic(""); }}>Adicionar conteúdo</button></div>
    <div className="learning-management-list">{visibleTopics.map((topic) => <div className="learning-management-topic" key={topic.id}><div className="learning-management-grid"><label>Conteúdo<input value={topic.name} onChange={(event) => onTopics((current) => current.map((item) => item.id === topic.id ? { ...item, name: event.target.value } : item))} /></label><label>Complexidade<select value={topic.complexity ?? 1} onChange={(event) => onTopics((current) => current.map((item) => item.id === topic.id ? { ...item, complexity: Number(event.target.value) } : item))}>{Array.from({ length: 10 }, (_, index) => <option key={index} value={index + 1}>Nível {index + 1}</option>)}</select></label></div><label>Competências (uma por linha)<textarea rows={2} value={((topic as StudyTopic & { competences?: string[] }).competences ?? []).join("\n")} onChange={(event) => onTopics((current) => current.map((item) => item.id === topic.id ? { ...item, competences: event.target.value.split("\n").map((line) => line.trim()).filter(Boolean) } : item))} /></label><button type="button" className="button-secondary" disabled={topic.status !== "Pendente"} onClick={() => onTopics((current) => current.filter((item) => item.id !== topic.id))}>Remover conteúdo pendente</button></div>)}</div>
  </div>}</details>;
}
