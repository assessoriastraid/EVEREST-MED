import { useMemo, useRef, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, SlidersHorizontal, Trash2 } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { FiveStepSession } from "../types";
import { displayDate } from "../utils/dates";
import { filterPacHistory, pacHistoryEntries, pacHistoryOutcomes, type PacHistoryFilters } from "../utils/pacHistory";

const emptyFilters: PacHistoryFilters = { from: "", to: "", subject: "", pillar: "", outcome: "" };
const pageSize = 8;

export function PacHistory({ data, activeId, hasDraft, onView, onDelete }: {
  data: StudyData;
  activeId: string;
  hasDraft: boolean;
  onView: (id: string) => void;
  onDelete: (session: FiveStepSession) => void;
}) {
  const [filters, setFilters] = useState(emptyFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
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
  const days = new Map<string, typeof matches>();
  for (const entry of matches.slice(offset, offset + pageSize)) {
    const group = days.get(entry.day);
    if (group) group.push(entry);
    else days.set(entry.day, [entry]);
  }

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
          <h2 id="pac-history-title">Histórico de tentativas</h2>
          {entries.length > 0 && <p>{entries.length} {entries.length === 1 ? "tentativa" : "tentativas"}</p>}
        </div>
        {entries.length > 0 && (
          <button type="button" className="pac-secondary pac-history-toggle" aria-expanded={filtersOpen} aria-controls="pac-history-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={17} aria-hidden="true" /> Filtros{filterCount > 0 && <span>{filterCount}</span>}
          </button>
        )}
      </header>
      {entries.length === 0 ? <p>Seus ciclos registrados aparecem aqui.</p> : (
        <>
          <div className="pac-history-filters" id="pac-history-filters" hidden={!filtersOpen} role="group" aria-label="Filtrar tentativas">
            <fieldset className="pac-history-period">
              <legend>Período</legend>
              <label>Data inicial<input type="date" value={filters.from} max={filters.to || undefined}
                aria-invalid={invalidRange} onChange={(event) => updateFilters({ from: event.target.value })} /></label>
              <label>Data final<input type="date" value={filters.to} min={filters.from || undefined}
                aria-invalid={invalidRange} onChange={(event) => updateFilters({ to: event.target.value })} /></label>
            </fieldset>
            <div className="pac-history-selects">
              <label>Matéria<select value={filters.subject} onChange={(event) => updateFilters({ subject: event.target.value, pillar: "" })}>
                <option value="">Todas</option>
                {subjects.map((subject) => <option key={subject}>{subject}</option>)}
              </select></label>
              <label>Pilar<select value={filters.pillar} onChange={(event) => updateFilters({ pillar: event.target.value })}>
                <option value="">Todos</option>
                {pillars.map(({ pillarKey, pillarTitle, subject }) => (
                  <option key={pillarKey} value={pillarKey}>{!filters.subject && subject ? `${subject} · ` : ""}{pillarTitle}</option>
                ))}
              </select></label>
              <label>Resultado<select value={filters.outcome} onChange={(event) => updateFilters({ outcome: event.target.value as PacHistoryFilters["outcome"] })}>
                <option value="">Todos</option>
                {Object.entries(pacHistoryOutcomes).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select></label>
            </div>
          </div>
          <div className="pac-history-list-head">
            <p ref={listStart} role="status">{listStatus}</p>
            {filterCount > 0 && (
              <button type="button" className="pac-tool" onClick={() => updateFilters(emptyFilters)}>Limpar filtros</button>
            )}
          </div>
          {[...days].map(([day, entriesForDay]) => (
            <section className="pac-history-day" key={day}>
              <h3><CalendarDays size={16} aria-hidden="true" /> {displayDate(entriesForDay[0].session.date, { day: "numeric", month: "long", year: "numeric" })}</h3>
              <ul className="pac-history-list">
                {entriesForDay.map(({ session, subject, pillarTitle, outcome }) => (
                  <li key={session.id}>
                    <div className="pac-history-topic">
                      <strong>{session.topicName}</strong>
                      {(subject || pillarTitle) && <span>{[subject, pillarTitle].filter(Boolean).join(" · ")}</span>}
                    </div>
                    <div className="pac-history-details">
                      <span className="pac-history-outcome" data-result={outcome}>{pacHistoryOutcomes[outcome]}</span>
                      {session.pac?.attempt != null && <span>Tentativa {session.pac.attempt}</span>}
                    </div>
                    <div className="pac-history-actions">
                      <button type="button" className="pac-secondary" disabled={hasDraft || activeId === session.id}
                        onClick={() => onView(session.id)}>Ver resultado <ArrowUpRight size={15} aria-hidden="true" /></button>
                      <button type="button" className="pac-secondary" aria-label={`Excluir tentativa de ${session.topicName}`}
                        onClick={() => onDelete(session)}><Trash2 size={16} aria-hidden="true" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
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
