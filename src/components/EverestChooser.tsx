import { useState } from "react";
import type { FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Archive,
  Check,
  Mountain,
  Plus,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";

export function EverestChooser({
  everests,
  activeId,
  onSelect,
  onCreate,
  onBackup,
  onBack,
}: {
  everests: { id: string; objective: string; data: StudyData }[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onCreate: (objective: string, subject: string, contents: string[]) => void;
  onBackup: () => void;
  onBack: () => void;
}) {
  const [creating, setCreating] = useState(!everests.length);
  const [objective, setObjective] = useState("");
  const [subject, setSubject] = useState("");
  const [contents, setContents] = useState("");
  const [error, setError] = useState("");

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!objective.trim()) {
      setError("Escreva o objetivo que você quer estudar.");
      return;
    }
    const names = [
      ...new Set(
        contents
          .split(/\r?\n/)
          .map((line) => line.trim())
          .filter(Boolean),
      ),
    ];
    if (names.length && !subject.trim()) {
      setError("Dê um nome à matéria desses conteúdos.");
      return;
    }
    onCreate(objective.trim(), subject.trim(), names);
  };

  const first = everests.length === 0;
  return (
    <section
      className="everest-chooser"
      aria-labelledby="everest-chooser-title"
    >
      <header className="summit-hero">
        <div className="summit-frame">
          <div className="summit-top">
            <span className="summit-brand">
              <Mountain size={24} strokeWidth={2} aria-hidden="true" /> Everesty
            </span>
            {!first && (
              <button
                className="summit-back"
                type="button"
                onClick={() => {
                  if (creating) {
                    setCreating(false);
                    setError("");
                  } else {
                    onBack();
                  }
                }}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                {creating ? "Meus Everests" : "Voltar aos estudos"}
              </button>
            )}
          </div>
          <div className="summit-headline">
            <h1 id="everest-chooser-title" tabIndex={-1}>
              {creating ? (
                <>
                  {first ? "Monte seu" : "Crie um"}{" "}
                  <em>{first ? "primeiro Everest" : "novo Everest"}</em>
                </>
              ) : (
                <>
                  Escolha sua <em>próxima subida.</em>
                </>
              )}
            </h1>
            <p>
              {creating
                ? "Defina o que quer estudar e adicione os primeiros conteúdos, se quiser."
                : "Escolha o objetivo que você quer estudar agora."}
            </p>
          </div>
        </div>
      </header>
      <div className="summit-surface">
        {creating ? (
          <form className="summit-form" onSubmit={submit}>
            <div className="summit-field">
              <label htmlFor="everest-objective">Qual é o seu objetivo?</label>
              <input
                id="everest-objective"
                required
                maxLength={90}
                value={objective}
                placeholder="Ex.: Psicologia"
                onChange={(event) => setObjective(event.target.value)}
              />
            </div>
            <div className="summit-starting-content">
              <div className="summit-field">
                <label htmlFor="everest-subject">
                  Primeira matéria <small>(opcional)</small>
                </label>
                <input
                  id="everest-subject"
                  maxLength={100}
                  value={subject}
                  placeholder="Ex.: Psicologia social"
                  onChange={(event) => setSubject(event.target.value)}
                />
              </div>
              <div className="summit-field">
                <label htmlFor="everest-contents">
                  Conteúdos <small>(opcional, um por linha)</small>
                </label>
                <textarea
                  id="everest-contents"
                  rows={3}
                  maxLength={2500}
                  value={contents}
                  placeholder={
                    "Ex.: Teoria do apego\nDesenvolvimento cognitivo"
                  }
                  onChange={(event) => setContents(event.target.value)}
                />
              </div>
            </div>
            {error && (
              <p className="summit-error" role="alert">
                {error}
              </p>
            )}
            <button className="summit-primary summit-submit" type="submit">
              Criar Everest <ArrowUpRight size={18} aria-hidden="true" />
            </button>
          </form>
        ) : (
          <>
            <div className="summit-list-heading">
              <h2>Meus Everests</h2>
              <button
                className="summit-primary"
                type="button"
                onClick={() => {
                  setCreating(true);
                  requestAnimationFrame(() =>
                    document.getElementById("everest-chooser-title")?.focus(),
                  );
                }}
              >
                <Plus size={17} aria-hidden="true" /> Novo Everest
              </button>
            </div>
            <ul className="summit-grid">
              {everests.map(({ id, objective, data }) => {
                const total = data.topics.length;
                const mastered = data.topics.filter(
                  ({ status }) => status === "Dominado",
                ).length;
                return (
                  <li key={id}>
                    <button
                      className={`summit-option ${id === activeId ? "is-current" : ""}`}
                      type="button"
                      onClick={() => onSelect(id)}
                    >
                      <span className="summit-option-top">
                        <strong>{objective}</strong>
                        <span className="summit-option-arrow">
                          <ArrowUpRight size={19} aria-hidden="true" />
                        </span>
                      </span>
                      {id === activeId && (
                        <span className="summit-current">
                          <Check size={13} aria-hidden="true" /> Em uso
                        </span>
                      )}
                      <span className="summit-progress">
                        {total > 0 ? (
                          <>
                            <span className="summit-track" aria-hidden="true">
                              <span
                                style={{
                                  width: `${(100 * mastered) / total}%`,
                                }}
                              />
                            </span>
                            <small>
                              {mastered} de {total}{" "}
                              {total === 1
                                ? "conteúdo dominado"
                                : "conteúdos dominados"}
                            </small>
                          </>
                        ) : (
                          <small>Sem conteúdos cadastrados</small>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {activeId && (
              <div className="summit-list-footer">
                <button
                  className="summit-backup"
                  type="button"
                  onClick={onBackup}
                >
                  <Archive size={15} aria-hidden="true" /> Backup do Everest
                  atual
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
