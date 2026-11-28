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

  return (
    <section
      className="everest-chooser"
      aria-labelledby="everest-chooser-title"
    >
      <div className="everest-chooser-heading">
        <span className="brand-symbol">
          <Mountain size={22} aria-hidden="true" />
        </span>
        <div>
          <h1 id="everest-chooser-title">
            {creating
              ? everests.length
                ? "Novo Everest"
                : "Monte seu primeiro Everest"
              : "Meus Everests"}
          </h1>
          <p>
            {creating
              ? "Dê um nome ao seu objetivo. Você pode adicionar os conteúdos agora ou depois."
              : "Escolha o objetivo que você quer estudar agora."}
          </p>
        </div>
      </div>
      {creating ? (
        <form className="surface-panel app-form everest-form" onSubmit={submit}>
          <label>
            Qual é o seu objetivo?
            <input
              required
              maxLength={90}
              value={objective}
              placeholder="Ex.: Medicina, Psicologia ou inglês"
              onChange={(event) => setObjective(event.target.value)}
            />
          </label>
          <label>
            Primeira matéria (opcional)
            <input
              maxLength={100}
              value={subject}
              placeholder="Ex.: Psicologia do desenvolvimento"
              onChange={(event) => setSubject(event.target.value)}
            />
          </label>
          <label>
            Conteúdos (opcional, um por linha)
            <textarea
              rows={4}
              maxLength={2500}
              value={contents}
              placeholder={"Ex.: Teoria do apego\nDesenvolvimento cognitivo"}
              onChange={(event) => setContents(event.target.value)}
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="button-row">
            <button className="button-primary" type="submit">
              <Plus size={16} /> Criar Everest
            </button>
            {everests.length > 0 && (
              <button
                className="button-secondary"
                type="button"
                onClick={() => setCreating(false)}
              >
                Voltar aos meus Everests
              </button>
            )}
          </div>
        </form>
      ) : (
        <>
          <ul className="everest-grid">
            {everests.map(({ id, objective, data }) => (
              <li key={id}>
                <button
                  className="everest-option"
                  type="button"
                  onClick={() => onSelect(id)}
                >
                  <Mountain size={23} strokeWidth={1.7} aria-hidden="true" />
                  <span>
                    <strong>{objective}</strong>
                    <small>
                      {data.topics.length}{" "}
                      {data.topics.length === 1 ? "conteúdo" : "conteúdos"}
                      {activeId === id ? " · Em uso" : ""}
                    </small>
                  </span>
                  {activeId === id ? (
                    <Check size={17} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight size={17} aria-hidden="true" />
                  )}
                </button>
              </li>
            ))}
          </ul>
          <div className="button-row everest-actions">
            <button
              className="button-primary"
              type="button"
              onClick={() => setCreating(true)}
            >
              <Plus size={16} /> Novo Everest
            </button>
            {activeId && (
              <button
                className="button-secondary"
                type="button"
                onClick={onBackup}
              >
                <Archive size={16} /> Backup do Everest atual
              </button>
            )}
            <button className="button-secondary" type="button" onClick={onBack}>
              <ArrowLeft size={16} /> Voltar aos estudos
            </button>
          </div>
        </>
      )}
    </section>
  );
}
