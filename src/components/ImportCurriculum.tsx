import { useState, type FormEvent } from "react";
import { Copy, FileUp, X } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import { parseCurriculum, template } from "../utils/importCurriculum";
import type { Update } from "./Protocol";

export function ImportCurriculum({
  data,
  update,
  onClose,
}: {
  data: StudyData;
  update: Update;
  onClose: () => void;
}) {
  const [raw, setRaw] = useState("");
  const [feedback, setFeedback] = useState("");
  const [showTemplate, setShowTemplate] = useState(false);
  const { subjects, errors } = parseCurriculum(raw, data.pillarsData);
  const canImport = subjects.length > 0 && errors.length === 0;

  async function copyTemplate() {
    try {
      await navigator.clipboard.writeText(template);
      setFeedback("Modelo copiado.");
      setShowTemplate(false);
    } catch {
      setShowTemplate(true);
      setFeedback("Selecione o modelo abaixo para copiar.");
    }
  }

  function confirmImport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canImport) return;

    let addedCount = 0;
    update((current) => {
      const result = parseCurriculum(raw, current.pillarsData);
      if (result.errors.length || !result.subjects.length) return current;

      const added = result.subjects.map((subject) => ({
        ...subject,
        id: crypto.randomUUID(),
      }));
      addedCount = added.length;
      return {
        ...current,
        pillarsData: [...current.pillarsData, ...added],
        topics: [
          ...current.topics,
          ...added.flatMap((subject) =>
            subject.levels.flatMap((pillar) =>
              pillar.sublevels.map((name) => ({
                id: crypto.randomUUID(),
                subjectName: subject.name,
                name,
                area: subject.area,
                level: pillar.level,
                incidence: "Média" as const,
                status: "Pendente" as const,
              })),
            ),
          ),
        ],
      };
    });
    if (addedCount === 0) {
      setFeedback("Revise a estrutura para tentar novamente.");
      return;
    }
    setRaw("");
    setShowTemplate(false);
    setFeedback(addedCount === 1
      ? "Matéria adicionada à jornada."
      : `${addedCount} matérias adicionadas à jornada.`);
  }

  return (
    <section id="curriculum-import" className="surface-panel curriculum-import" aria-labelledby="curriculum-import-title">
      <header className="curriculum-import-heading">
        <span className="curriculum-import-icon"><FileUp size={21} aria-hidden="true" /></span>
        <div>
          <h2 id="curriculum-import-title">Importação inteligente</h2>
          <p>Cole sua estrutura de estudos e confira a prévia antes de importar.</p>
        </div>
        <button type="button" className="icon-button" aria-label="Fechar importação" onClick={onClose}>
          <X size={18} aria-hidden="true" />
        </button>
      </header>
      <form className="curriculum-import-form" onSubmit={confirmImport}>
        <div className="curriculum-import-grid">
          <label>
            Estrutura de estudos
            <textarea
              rows={7}
              spellCheck={false}
              value={raw}
              onChange={(event) => {
                setRaw(event.target.value);
                setFeedback("");
                setShowTemplate(false);
              }}
              placeholder={template}
            />
          </label>
          <div className="curriculum-import-preview">
            <h3>Prévia da importação</h3>
            {errors.length > 0 ? (
              <ul className="curriculum-import-errors">
                {errors.map((error) => <li key={error}>{error}</li>)}
              </ul>
            ) : subjects.length > 0 ? (
              <ul className="curriculum-import-tree">
                {subjects.map((subject) => (
                  <li key={subject.id}>
                    <strong>{subject.name}</strong>
                    <ul>
                      {subject.levels.map((pillar) => (
                        <li key={pillar.level}>
                          {pillar.title}
                          {pillar.sublevels.length > 0 && (
                            <ul>{pillar.sublevels.map((name) => <li key={name}>{name}</li>)}</ul>
                          )}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : (
              <p>As matérias, os pilares e os subpilares aparecem aqui.</p>
            )}
          </div>
        </div>
        <div className="curriculum-import-actions">
          <button type="button" className="button-secondary" onClick={copyTemplate}>
            <Copy size={16} aria-hidden="true" /> Copiar modelo
          </button>
          <button type="submit" className="button-primary" disabled={!canImport}>
            <FileUp size={16} aria-hidden="true" /> Confirmar importação
          </button>
        </div>
        <p className="curriculum-import-feedback" role="status">{feedback}</p>
      </form>
      {showTemplate && <pre className="curriculum-import-model" tabIndex={0}>{template}</pre>}
    </section>
  );
}
