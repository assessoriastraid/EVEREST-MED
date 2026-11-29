import { useState } from "react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import type { StudyTopic } from "../types";
export function ContentDetails({
  data,
  update,
}: {
  data: StudyData;
  update: Update;
}) {
  const [topicId, choose] = useState(""),
    [message, setMessage] = useState("");
  const topic = data.topics.find((t) => t.id === topicId);
  const formKey = topic?.id ?? "";
  return (
    <details className="v1-panel">
      <summary>Organizar subpilar e critérios de domínio</summary>
      <label>
        Subpilar
        <select
          value={topicId}
          onChange={(e) => {
            choose(e.target.value);
            setMessage("");
          }}
        >
          <option value="">Escolha um conteúdo</option>
          {data.topics.map((t) => (
            <option key={t.id} value={t.id}>
              {t.subjectName} · {t.name}
            </option>
          ))}
        </select>
      </label>
      {topic && (
        <form
          key={formKey}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget),
              subject = data.pillarsData.find((s) => s.id === f.get("subject")),
              level = Number(f.get("level")),
              prerequisites = f.getAll("prerequisites").map(String);
            if (!subject?.levels.some((p) => p.level === level)) {
              setMessage("Escolha um pilar existente na matéria de destino.");
              return;
            }
            const name = String(f.get("name")).trim();
            if (
              data.topics.some(
                (t) =>
                  t.id !== topicId &&
                  t.subjectName === subject.name &&
                  t.name.toLowerCase() === name.toLowerCase(),
              )
            ) {
              setMessage("Já existe um conteúdo com esse nome na matéria.");
              return;
            }
            const visited = new Set<string>();
            const cycle = (id: string): boolean => {
              if (id === topicId) return true;
              if (visited.has(id)) return false;
              visited.add(id);
              return (
                data.topics.find((t) => t.id === id)?.prerequisites ?? []
              ).some(cycle);
            };
            if (prerequisites.some(cycle)) {
              setMessage(
                "Esse pré-requisito criaria uma dependência circular.",
              );
              return;
            }
            const changed: StudyTopic = {
              ...topic,
              name,
              subjectName: subject.name,
              area: subject.area,
              level,
              complexity: Number(f.get("complexity")),
              weight: Number(f.get("weight")),
              notes: String(f.get("notes")),
              prerequisites,
            };
            update((c) => {
              const seen = { ...c.seenSublevels };
              const original = c.pillarsData.find(
                  (s) => s.name === topic.subjectName,
                ),
                previous = original?.levels.find((p) =>
                  p.sublevels.includes(topic.name),
                );
              if (original && previous) {
                const oldKey =
                  original.id + "::" + previous.level + "::" + topic.name;
                const newKey = subject.id + "::" + level + "::" + name;
                if (oldKey !== newKey && oldKey in seen) {
                  seen[newKey] = seen[oldKey];
                  delete seen[oldKey];
                }
              }
              return {
                ...c,
                seenSublevels: seen,
                topics: c.topics.map((t) => (t.id === topicId ? changed : t)),
                pillarsData: c.pillarsData.map((s) => ({
                  ...s,
                  levels: s.levels.map((p) => {
                    const atSource =
                        s.id === original?.id && p.level === previous?.level,
                      atTarget = s.id === subject.id && p.level === level;
                    let names = p.sublevels;
                    if (atSource && atTarget)
                      names = names.map((n) => (n === topic.name ? name : n));
                    else if (atSource)
                      names = names.filter((n) => n !== topic.name);
                    if (atTarget && !names.includes(name))
                      names = [...names, name];
                    return { ...p, sublevels: names };
                  }),
                })),
              };
            });
            setMessage("Alterações registradas na jornada.");
          }}
        >
          <label>
            Nome
            <input name="name" defaultValue={topic.name} required />
          </label>
          <label>
            Matéria de destino
            <select
              name="subject"
              defaultValue={
                data.pillarsData.find((s) => s.name === topic.subjectName)?.id
              }
              required
            >
              {data.pillarsData.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Número do pilar
            <input
              name="level"
              type="number"
              min="1"
              defaultValue={topic.level}
              required
            />
          </label>
          <label>
            Complexidade de 1 a 10
            <input
              type="number"
              min="1"
              max="10"
              name="complexity"
              defaultValue={topic.complexity ?? Math.min(10, topic.level)}
              required
            />
          </label>
          <label>
            Peso curricular
            <input
              type="number"
              min=".01"
              step="any"
              name="weight"
              defaultValue={topic.weight ?? 1}
              required
            />
          </label>
          <label>
            Pré-requisitos
            <select
              multiple
              name="prerequisites"
              defaultValue={topic.prerequisites ?? []}
            >
              {data.topics
                .filter((t) => t.id !== topicId)
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </label>
          <label>
            Descrição e observações
            <textarea name="notes" defaultValue={topic.notes} />
          </label>
          <button>Salvar subpilar</button>
        </form>
      )}
      <p role="status">{message}</p>
    </details>
  );
}
