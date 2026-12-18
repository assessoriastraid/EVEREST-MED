import { useId, useMemo, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, ListFilter, SlidersHorizontal, Trash2 } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { FiveStepSession } from "../types";
import { dateKey, displayDate } from "../utils/dates";
import { filterPacHistory, pacHistoryEntries, pacHistoryOutcomes, type PacHistoryFilters } from "../utils/pacHistory";

const emptyFilters: PacHistoryFilters = { query: "", from: "", to: "", subject: "", pillar: "", outcome: "" };
const pageSize = 8;

function PacHistoryDate({ label, value, max, min, onChange }: { label: string; value: string; max?: string; min?: string; onChange: (value: string) => void }) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const openCalendar = () => {
    const input = inputRef.current;
    if (!input) return;
    input.focus();
    try { if (input.showPicker) input.showPicker(); else input.click(); }
    catch { input.click(); }
  };
  return <div className="question-date-field"><label htmlFor={id}>{label}</label><div className="question-date-control"><input ref={inputRef} id={id} type="date" value={value} min={min} max={max} onChange={(event) => onChange(event.target.value)} /><button type="button" aria-label={`Abrir calendário de ${label.toLocaleLowerCase("pt-BR")}`} onClick={openCalendar}><CalendarDays size={18} aria-hidden="true" /></button></div></div>;
}

export function PacHistory({ data, activeId, hasDraft, onView, onDelete }: {
  data: StudyData;
  activeId: string;
  hasDraft: boolean;
  onView: (id: string) => void;
  onDelete: (session: FiveStepSession) => void;
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [page, setPage] = useState(0);
  const listStart = useRef<HTMLParagraphElement>(null);
  const { fiveStepSessions, topics, pillarsData } = data;
  const entries = useMemo(() => pacHistoryEntries({ fiveStepSessions, topics, pillarsData }), [fiveStepSessions, topics, pillarsData]);
  const subjects = useMemo(() => [...new Set(entries.map((entry) => entry.subject).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "pt-BR")), [entries]);
  const pillars = useMemo(() => [...new Map(entries.filter((entry) => entry.pillarKey && (!filters.subject || filters.subject === entry.subject))
    .map((entry) => [entry.pillarKey, entry])).values()]
    .sort((a, b) => a.subject.localeCompare(b.subject, "pt-BR") || (a.level ?? 0) - (b.level ?? 0)), [entries, filters.subject]);
  const matches = useMemo(() => filterPacHistory(entries, filters), [entries, filters]);
  const pageCount = Math.ceil(matches.length / pageSize);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const offset = currentPage * pageSize;
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);
  const filterCount = Object.values(filters).filter(Boolean).length;
  const listStatus = invalidRange ? "A data inicial deve ser anterior ou igual à final."
    : matches.length === 0 ? "Nenhuma tentativa encontrada."
    : pageCount > 1 || filterCount > 0 ? `${offset + 1}–${Math.min(offset + pageSize, matches.length)} de ${matches.length}`
    : "";
  const pageEntries = matches.slice(offset, offset + pageSize);

  function updateFilters(patch: Partial<PacHistoryFilters>) {
    setFilters((current) => ({ ...current, ...patch }));
    setPage(0);
  }

  function goToPage(next: number) {
    setPage(next);
    listStart.current?.scrollIntoView({ block: "start" });
  }

  return (
    <section className="pac-history" aria-labelledby="pac-history-title">
      <header className="pac-history-heading">
        <div>
          <h2 id="pac-history-title"><ListFilter size={22} aria-hidden="true" /> Histórico de tentativas <strong>{entries.length}</strong></h2>
          {entries.length > 0 && <p>{entries.length} {entries.length === 1 ? "tentativa" : "tentativas"}</p>}
        </div>
      </header>
      {entries.length === 0 ? <p>Seus ciclos registrados aparecem aqui.</p> : (
        <>
          <div className="pac-history-filters question-history-filters" role="group" aria-label="Filtrar tentativas">
            <div className="question-history-filter-title"><SlidersHorizontal size={17} aria-hidden="true" /><strong>Filtros</strong></div>
            <label>Matéria<select value={filters.subject} onChange={(event) => updateFilters({ subject: event.target.value, pillar: "" })}>
              <option value="">Todas as matérias</option>
              {subjects.map((subject) => <option key={subject}>{subject}</option>)}
            </select></label>
            <label>Pilar<select value={filters.pillar} onChange={(event) => updateFilters({ pillar: event.target.value })}>
              <option value="">Todos os pilares</option>
              {pillars.map(({ pillarKey, pillarTitle, subject }) => (
                <option key={pillarKey} value={pillarKey}>{!filters.subject && subject ? `${subject} · ` : ""}{pillarTitle}</option>
              ))}
            </select></label>
            <PacHistoryDate label="Data inicial" value={filters.from} max={filters.to || dateKey()} onChange={(from) => updateFilters({ from })} />
            <PacHistoryDate label="Data final" value={filters.to} min={filters.from || undefined} max={dateKey()} onChange={(to) => updateFilters({ to })} />
            <label>Resultado<select value={filters.outcome} onChange={(event) => updateFilters({ outcome: event.target.value as PacHistoryFilters["outcome"] })}>
              <option value="">Todos os resultados</option>
              {Object.entries(pacHistoryOutcomes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select></label>
            <label>Buscar<input type="search" value={filters.query ?? ""} onChange={(event) => updateFilters({ query: event.target.value })} placeholder="Conteúdo, fonte ou anotação" /></label>
          </div>
          <div className="pac-history-list-head">
            <p ref={listStart} role="status">{listStatus}</p>
            {filterCount > 0 && (
              <button type="button" className="pac-tool" onClick={() => updateFilters(emptyFilters)}>Limpar filtros</button>
            )}
          </div>
          <ul className="pac-history-list question-history">
            {pageEntries.map(({ session, subject, pillarTitle, outcome }) => (
              <li className="question-history-row" key={session.id}>
                <div className="question-history-main">
                  <strong className="question-history-topic">{session.topicName}</strong>
                  <div className="question-history-meta">
                    {subject && <span className="question-history-subject">{subject}</span>}
                    {session.pac?.pillar && <span>Pilar {String(session.pac.pillar).padStart(2, "0")}</span>}
                    <time dateTime={session.date}>{displayDate(session.date)}</time>
                  </div>
                  <p className="question-history-context"><span>{pillarTitle}</span><span className="pac-history-outcome" data-result={outcome}>{pacHistoryOutcomes[outcome]}</span>{session.pac?.attempt != null && <span>Tentativa {session.pac.attempt}</span>}</p>
                </div>
                <div className="pac-history-score question-history-score" data-result={outcome}>
                  <span><strong>{session.step5Correct}</strong> de 20 acertos</span>
                  <div className="question-history-score-track" aria-hidden="true"><i style={{ width: `${Math.min(100, session.step5Correct / 20 * 100)}%` }} /></div>
                </div>
                <div className="pac-history-actions button-row">
                  <button type="button" className="pac-secondary" disabled={hasDraft || activeId === session.id}
                    onClick={() => onView(session.id)}>Ver resultado <ArrowUpRight size={15} aria-hidden="true" /></button>
                  <button type="button" className="pac-secondary" aria-label={`Excluir tentativa de ${session.topicName}`}
                    onClick={() => onDelete(session)}><Trash2 size={16} aria-hidden="true" /></button>
                </div>
              </li>
            ))}
          </ul>
          {pageCount > 1 && (
            <nav className="pac-history-pages" aria-label="Páginas do histórico">
              <button type="button" className="pac-secondary" aria-label="Página anterior" disabled={currentPage === 0}
                onClick={() => goToPage(currentPage - 1)}><ChevronLeft size={17} aria-hidden="true" /></button>
              <span>Página {currentPage + 1} de {pageCount}</span>
              <button type="button" className="pac-secondary" aria-label="Próxima página" disabled={currentPage + 1 >= pageCount}
                onClick={() => goToPage(currentPage + 1)}><ChevronRight size={17} aria-hidden="true" /></button>
            </nav>
          )}
        </>
      )}
    </section>
  );
}
