import { useEffect, useMemo, useState } from "react";
import { Archive, ArrowUpRight, Copy, FileText, FolderOpen, Pencil, Plus, Settings2, SlidersHorizontal, Trash2 } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import {
  competencies, driveFolder, emptyEssayFilter, essayCategoryList, essayLabel, essayParts, essayRange, essayReport, essayStats, essayRecordText,
  essayTotal, filterEssays, formatEssayNumber as fmt, matchesEssayError, normalizeEssayText, numberedEssays, partKeys, previousEssayRange, requestedEssayDrive, requestedEssaySamples,
  type EssayCategory, type EssayFilter, type EssaySettings, type NumberedEssay,
} from "../utils/essays";
import { Modal } from "./ui/WorkspaceUI";
import { EssayEditor, type EssayEditorDraft } from "./EssayEditor";
import { EssayCompetencies, EssayDiagnosis, EssayEmpty, EssayEvolution } from "./EssayCharts";
import { addEssayTestRecords, removeEssayTestRecords } from "../utils/essayTestRecords";
import "./essays.css";

type DraftCache = { draft: EssayEditorDraft; sent?: string };
const readDraft = (key: string): DraftCache | undefined => {
  try {
    const cached = JSON.parse(localStorage.getItem(key) ?? "null") as DraftCache | null;
    return cached?.draft?.essay?.id && cached.draft.grades?.length === 5 ? cached : undefined;
  } catch {
    return undefined;
  }
};

function EssayConfiguration({ initial, drive, categories, onSave }: {
  initial: EssaySettings; drive: string; categories: EssayCategory[];
  onSave: (settings: EssaySettings, drive: string) => void;
}) {
  const [settings, setSettings] = useState(initial);
  const [address, setAddress] = useState(drive);
  const [catalog, setCatalog] = useState(categories);
  const [newLabel, setNewLabel] = useState("");
  const [error, setError] = useState("");

  function addCategory() {
    const label = newLabel.trim();
    if (!label) return;
    if (catalog.some((item) => normalizeEssayText(item.label) === normalizeEssayText(label))) {
      setError("Já existe uma categoria com esse nome.");
      return;
    }
    setCatalog([...catalog, { id: crypto.randomUUID(), label }]);
    setNewLabel("");
    setError("");
  }

  return <form className="essay-settings" onSubmit={(event) => {
    event.preventDefault();
    const folder = driveFolder(address);
    if (address.trim() && !folder) {
      setError("Cole o link HTTPS da pasta principal do Google Drive.");
      return;
    }
    const names = catalog.map((item) => normalizeEssayText(item.label));
    if (names.some((name) => !name) || new Set(names).size !== names.length) {
      setError("As categorias precisam ter nomes preenchidos e distintos.");
      return;
    }
    onSave({ ...settings, categories: catalog.map((item) => ({ ...item, label: item.label.trim() })) }, folder);
  }}>
    <label>Link da pasta principal do Google Drive
      <input type="url" value={address} placeholder="https://drive.google.com/drive/folders/…" onChange={(event) => setAddress(event.target.value)} />
    </label>
    <fieldset className="essay-fields"><legend>Metas da jornada</legend>
      {([["target", "Meta de pontuação", 1000], ["weekly", "Redações por semana", 100], ["monthly", "Redações por mês", 1000]] as const)
        .map(([key, label, max]) => <label key={key}>{label}
          <input type="number" min={1} max={max} step={1} value={settings[key] ?? ""} onChange={(event) =>
            setSettings({ ...settings, [key]: event.target.value === "" ? undefined : Number(event.target.value) })} />
        </label>)}
    </fieldset>
    <details>
      <summary>Metas específicas por competência</summary>
      <div className="essay-fields">
        {competencies.map((item, index) => <label key={item.title}>C{index + 1} · {item.title}
          <input type="number" min={0} max={200} step={1} placeholder={settings.target == null ? undefined : String(settings.target / 5)}
            value={settings.competenceTargets?.[index] ?? ""} onChange={(event) => setSettings({
              ...settings, competenceTargets: competencies.map((_, i) => i === index
                ? event.target.value === "" ? null : Number(event.target.value) : settings.competenceTargets?.[i] ?? null),
            })} />
        </label>)}
      </div>
      <p className="essay-muted">Campos vazios usam um quinto da meta geral, quando definida.</p>
    </details>
    <details className="essay-category-settings">
      <summary>Gerenciar categorias de erro</summary>
      <div className="essay-actions"><label>Nova categoria<input value={newLabel} onChange={(event) => setNewLabel(event.target.value)} onKeyDown={(event) => {
        if (event.key === "Enter") { event.preventDefault(); addCategory(); }
      }} /></label>
        <button className="button-secondary" type="button" onClick={addCategory}>Adicionar</button>
      </div>
      <ol>{catalog.map((item, index) => <li key={item.id}>
        <input aria-label={`Nome da categoria ${index + 1}`} value={item.label} onChange={(event) =>
          setCatalog(catalog.map((entry) => entry.id === item.id ? { ...entry, label: event.target.value } : entry))} />
        <button className="button-secondary" type="button" disabled={index === 0} aria-label={`Subir ${item.label}`} onClick={() => {
          const ordered = [...catalog]; [ordered[index - 1], ordered[index]] = [ordered[index], ordered[index - 1]]; setCatalog(ordered);
        }}>↑</button>
        <button className="button-secondary" type="button" disabled={index === catalog.length - 1} aria-label={`Descer ${item.label}`} onClick={() => {
          const ordered = [...catalog]; [ordered[index + 1], ordered[index]] = [ordered[index], ordered[index + 1]]; setCatalog(ordered);
        }}>↓</button>
      </li>)}</ol>
    </details>
    {error && <p className="essay-message" role="alert">{error}</p>}
    <div className="essay-actions"><button className="button-primary">Salvar configurações</button></div>
  </form>;
}

const rangeOptions = [
  ["all", "Todo o histórico"], ["30", "Últimos 30 dias"], ["90", "Últimos 90 dias"],
  ["day", "Data"], ["week", "Semana"], ["month", "Mês"], ["year", "Ano"], ["custom", "Personalizado"],
] as const;

export function EssayCenter({ data, update, userId, journeyId, objective, saving, saveFailed }: {
  data: StudyData; update: Update; userId: string; journeyId: string; objective: string; saving: boolean; saveFailed: boolean;
}) {
  const today = dateKey();
  const storageKey = `everwesty:essay-draft:${userId}:${journeyId}`;
  const [cached] = useState(() => readDraft(storageKey));
  const [draft, setDraft] = useState<EssayEditorDraft | undefined>(() => {
    const persisted = cached?.sent && data.essays?.some((row) => row.id === cached.draft.essay.id && row.savedAt === cached.sent);
    return persisted && !saving && !saveFailed ? undefined : cached?.draft;
  });
  const [editorOpen, setEditorOpen] = useState(false);
  const [sent, setSent] = useState(cached?.sent);
  const [storageIssue, setStorageIssue] = useState(false);
  const [setupDrive] = useState(() => requestedEssayDrive(window.location.hash));
  const [settingsOpen, setSettingsOpen] = useState(!!setupDrive);
  const [setupSamples] = useState(() => requestedEssaySamples(window.location.hash));
  const [testAction, setTestAction] = useState<"add" | "remove" | null>(() => setupSamples && !data.essays?.some((row) => row.testSample) ? "add" : null);
  const [report, setReport] = useState("");
  const [view, setView] = useState<NumberedEssay>();
  const [deleteTarget, setDeleteTarget] = useState<NumberedEssay>();
  const [message, setMessage] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [period, setPeriod] = useState("all");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [filter, setFilter] = useState<EssayFilter>(emptyEssayFilter);
  const [onlyTests, setOnlyTests] = useState(() => setupSamples && !!data.essays?.some((row) => row.testSample));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const records = useMemo(() => numberedEssays(data.essays), [data.essays]);
  const testRecords = records.filter((row) => row.testSample);
  const settings = data.essaySettings ?? {};
  const categories = useMemo(() => essayCategoryList(settings, records), [data.essaySettings, records]);
  const range = essayRange(period, today, from, to);
  const earlierRange = previousEssayRange(range, period);
  const scope = onlyTests && testRecords.length ? testRecords : records;
  const visible = filterEssays(scope, filter, range);
  const stats = essayStats(visible, categories);
  const diagnosis = filter.category || filter.part || filter.competence
    ? essayStats(visible.map((row) => ({ ...row, errors: row.errors?.filter((error) => matchesEssayError(error, filter)) })), categories)
    : stats;
  const earlier = earlierRange && essayStats(filterEssays(scope, filter, earlierRange), categories);
  const selection = scope.filter((row) => selectedIds.includes(row.id));
  const nextNumber = Math.max(settings.nextNumber ?? 1, ...records.map((row) => row.number + 1));
  const folder = driveFolder(data.driveUrl ?? "");
  const pages = Math.ceil(visible.length / 12);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const months = new Map<string, NumberedEssay[]>();

  for (const row of [...visible].reverse().slice(currentPage * 12, currentPage * 12 + 12)) {
    const key = row.date.slice(0, 7);
    if (!months.has(key)) months.set(key, []);
    months.get(key)!.push(row);
  }

  useEffect(() => {
    if (!sent || saving || saveFailed || !data.essays?.some((row) => row.savedAt === sent)) return;
    try {
      if (readDraft(storageKey)?.sent === sent) {
        localStorage.removeItem(storageKey);
        if (!editorOpen) setDraft(undefined);
      }
      setSent(undefined);
    } catch {
      setStorageIssue(true);
    }
  }, [sent, saving, saveFailed, data.essays, storageKey, editorOpen]);

  useEffect(() => {
    if (!sent || saving || !saveFailed) return;
    const pending = readDraft(storageKey);
    if (pending?.sent === sent) setDraft((current) => current ?? pending.draft);
  }, [sent, saving, saveFailed, storageKey]);

  useEffect(() => {
    const openTests = () => {
      if (!requestedEssaySamples(window.location.hash)) return;
      if (testRecords.length) {
        setOnlyTests(true);
        setFilter(emptyEssayFilter);
        setPeriod("all");
        setPage(0);
      } else setTestAction("add");
    };
    window.addEventListener("hashchange", openTests);
    return () => window.removeEventListener("hashchange", openTests);
  }, [testRecords.length]);

  function closeSettings() {
    if (requestedEssayDrive(window.location.hash)) window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setSettingsOpen(false);
  }

  function closeTestAction() {
    if (requestedEssaySamples(window.location.hash)) {
      const params = new URLSearchParams(window.location.hash.slice(1));
      params.delete("essay-sample");
      const nextHash = params.toString();
      window.history.replaceState(null, "", window.location.pathname + window.location.search + (nextHash ? `#${nextHash}` : ""));
    }
    setTestAction(null);
  }

  function cache(value: EssayEditorDraft | undefined, timestamp?: string) {
    try {
      if (value) localStorage.setItem(storageKey, JSON.stringify({ draft: value, sent: timestamp }));
      else localStorage.removeItem(storageKey);
      setStorageIssue(false);
    } catch {
      setStorageIssue(true);
    }
  }

  function storeDraft(value: EssayEditorDraft) {
    setDraft(value);
    cache(value);
  }

  function start(row?: NumberedEssay) {
    if (draft && row?.id === draft.essay.id) {
      setEditorOpen(true);
      return;
    }
    if (draft && !window.confirm("Descartar o rascunho aberto para editar outro registro?")) return;
    const essay = row ?? {
      id: crypto.randomUUID(), number: nextNumber, date: today, theme: "", scores: null,
      feedback: competencies.map(() => ""), notes: "", errors: [],
    };
    storeDraft({ essay, corrected: essayTotal(essay) !== null, grades: essay.scores ?? competencies.map(() => null) });
    setEditorOpen(true);
  }

  function saveEssay(essay: NumberedEssay) {
    const savedAt = new Date().toISOString();
    if (draft) cache(draft, savedAt);
    setSent(savedAt);
    update((current) => {
      const rows = numberedEssays(current.essays);
      const existing = rows.find((row) => row.id === essay.id);
      const settings = current.essaySettings ?? {};
      const number = existing?.number ?? Math.max(settings.nextNumber ?? 1, ...rows.map((row) => row.number + 1));
      return {
        ...current, essays: [...rows.filter((row) => row.id !== essay.id), { ...essay, number, savedAt }],
        essaySettings: essay.testSample ? current.essaySettings : { ...settings, nextNumber: Math.max(number + 1, settings.nextNumber ?? 1) },
      };
    });
    setEditorOpen(false);
    setDraft(undefined);
    setMessage("Registro atualizado.");
  }

  function updateRow(row: NumberedEssay, remove: boolean) {
    update((current) => {
      const rows = numberedEssays(current.essays);
      return {
        ...current,
        essaySettings: row.testSample ? current.essaySettings : { ...current.essaySettings, nextNumber: Math.max(current.essaySettings?.nextNumber ?? 1, ...rows.map((item) => item.number + 1)) },
        essays: remove ? rows.filter((item) => item.id !== row.id)
          : rows.map((item) => item.id === row.id ? { ...item, archived: !row.archived } : item),
        assessments: remove ? current.assessments?.map((item) => item.essayId === row.id ? { ...item, essayId: undefined } : item) : current.assessments,
      };
    });
    if (remove && draft?.essay.id === row.id) { cache(undefined); setDraft(undefined); }
    setDeleteTarget(undefined);
    setSelectedIds((ids) => ids.filter((id) => id !== row.id));
  }

  async function copy(text: string, target: "link" | "report") {
    const notify = target === "report" ? setModalMessage : setMessage;
    try {
      await navigator.clipboard.writeText(text);
      notify(target === "report" ? "Relatório copiado." : "Link do Drive copiado.");
    } catch {
      notify(target === "report" ? "Selecione o texto para copiar manualmente." : text);
    }
  }

  function generate(rows: NumberedEssay[], comparison?: typeof earlier, draftGrades?: (number | null)[]) {
    setModalMessage("");
    setReport(essayReport(rows, categories, comparison, draftGrades));
  }

  function changeFilter(patch: Partial<EssayFilter>) { setFilter({ ...filter, ...patch }); setPage(0); }
  const countCards = [
    ["Realizadas", visible.length], ["Corrigidas", stats.corrected.length], ["Aguardando correção", visible.length - stats.corrected.length],
    ["Média geral", stats.average], ["Maior nota", stats.best], ["Última nota", stats.latest], ["Meta de pontuação", settings.target],
    ["Distância até a meta", settings.target != null && stats.latest != null ? Math.max(0, settings.target - stats.latest) : null],
  ] as const;

  return <div className="essay-center">
    <header className="essay-hero">
      <h1>Redações</h1>
      <div className="essay-actions">
        <button className="button-primary" type="button" onClick={() => start()}><Plus size={18} /> Nova redação</button>
        {folder ? <a className="button-secondary essay-drive" href={folder} target="_blank" rel="noopener noreferrer"><FolderOpen size={17} /> Acessar Drive</a>
          : <button type="button" className="button-secondary" onClick={() => setSettingsOpen(true)}><FolderOpen size={17} /> Acessar Drive</button>}
        <button className="button-secondary" type="button" disabled={!folder} onClick={() => void copy(folder, "link")}><Copy size={17} /> Copiar link do Drive</button>
      </div>
    </header>
    {!!testRecords.length && <div className="essay-panel-head essay-panel">
      <span><strong>Redações de teste</strong> · {testRecords.length}</span>
      <div className="essay-actions">
        <button className="button-secondary" type="button" onClick={() => { setOnlyTests(!onlyTests); setPage(0); }}>
          {onlyTests ? "Exibir todas" : "Exibir só as de teste"}
        </button>
        <button className="button-secondary" type="button" disabled={saving} onClick={() => setTestAction("remove")}>Remover dados de teste</button>
      </div>
    </div>}
    {draft && !editorOpen && <div className="essay-panel-head essay-panel">
      <span>Rascunho · {essayLabel(draft.essay)}{draft.essay.theme && ` · ${draft.essay.theme}`}</span>
      <button className="button-secondary" type="button" onClick={() => setEditorOpen(true)}>Retomar rascunho</button>
    </div>}
    <section className="essay-section" aria-labelledby="essay-indicators">
      <div className="essay-panel-head"><h2 id="essay-indicators">Indicadores gerais</h2>
        <button className="button-secondary" type="button" onClick={() => setSettingsOpen(true)}><Settings2 size={17} /> Metas, Drive e categorias</button>
      </div>
      <dl className="essay-metrics">{countCards.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{fmt(value)}</dd></div>)}</dl>
      {(settings.weekly != null || settings.monthly != null) && <p className="essay-muted">
        {settings.weekly != null && `Meta semanal · ${settings.weekly}`}{settings.weekly != null && settings.monthly != null && "  /  "}
        {settings.monthly != null && `Meta mensal · ${settings.monthly}`}
      </p>}
    </section>
    {(message || storageIssue) && <p role="status" className="essay-message">{storageIssue ? "O navegador não permitiu salvar o rascunho localmente." : message}</p>}

    <section className="essay-panel essay-filters" aria-label="Filtros da central">
      <div className="essay-fields">
        <label>Pesquisar<input type="search" placeholder="Tema ou número" value={filter.query} onChange={(event) => changeFilter({ query: event.target.value })} /></label>
        <label>Período<select value={period} onChange={(event) => { setPeriod(event.target.value); setPage(0); }}>
          {rangeOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
        </select></label>
        {["day", "week", "month", "year", "custom"].includes(period) && <label>{period === "custom" ? "De" : "Data de referência"}
          <input type="date" min="1900-01-01" max={today} value={from} onChange={(event) => { setFrom(event.target.value); setPage(0); }} />
        </label>}
        {period === "custom" && <label>Até<input type="date" min={from || "1900-01-01"} max={today} value={to}
          onChange={(event) => { setTo(event.target.value); setPage(0); }} /></label>}
      </div>
      <details><summary><SlidersHorizontal size={16} /> Mais filtros</summary>
        <div className="essay-fields">
          <label>{filter.competence ? "Nota mínima na competência" : "Nota mínima"}<input type="number" min={0} max={filter.competence ? 200 : 1000} value={filter.min} onChange={(event) => changeFilter({ min: event.target.value })} /></label>
          <label>{filter.competence ? "Nota máxima na competência" : "Nota máxima"}<input type="number" min={0} max={filter.competence ? 200 : 1000} value={filter.max} onChange={(event) => changeFilter({ max: event.target.value })} /></label>
          <label>Competência<select value={filter.competence} onChange={(event) => changeFilter({ competence: event.target.value, min: "", max: "" })}>
            <option value="">Todas</option>{competencies.map((item, i) => <option value={i} key={item.title}>C{i + 1} · {item.title}</option>)}
          </select></label>
          <label>Categoria de erro<select value={filter.category} onChange={(event) => changeFilter({ category: event.target.value })}>
            <option value="">Todas</option>{categories.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}
          </select></label>
          <label>Parte da redação<select value={filter.part} onChange={(event) => changeFilter({ part: event.target.value })}>
            <option value="">Todas</option>{partKeys.map((key) => <option key={key} value={key}>{essayParts[key]}</option>)}
          </select></label>
          <label>Status<select value={filter.status} onChange={(event) => changeFilter({ status: event.target.value })}>
            <option value="">Todos</option><option value="pending">Aguardando correção</option><option value="corrected">Corrigida</option>
          </select></label>
          <label className="essay-check"><input type="checkbox" checked={filter.archived} onChange={(event) => changeFilter({ archived: event.target.checked })} /> Apenas arquivadas</label>
          <button className="button-secondary" type="button" onClick={() => { setFilter(emptyEssayFilter); setPeriod("all"); setPage(0); }}>Limpar filtros</button>
        </div>
      </details>
      {range.from && range.to && range.from > range.to && <p role="alert" className="essay-message">A data inicial deve vir antes da final.</p>}
    </section>

    <EssayEvolution stats={stats} rows={visible} settings={settings} range={range} />
    <EssayCompetencies stats={stats} settings={settings} filter={filter.competence} />
    <EssayDiagnosis stats={diagnosis} earlier={earlier} category={filter.category} />

    <section className="essay-section" aria-labelledby="essay-history">
      <div className="essay-panel-head"><h2 id="essay-history">Histórico das redações</h2>
        {visible.length > 0 && <button className="button-secondary" type="button" onClick={() => {
          const ids = visible.map((row) => row.id);
          setSelectedIds((current) => ids.every((id) => current.includes(id)) ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]);
        }}>{visible.every((row) => selectedIds.includes(row.id)) ? "Desmarcar filtradas" : "Selecionar filtradas"}</button>}
      </div>
      {months.size === 0 && <EssayEmpty>Nenhuma redação nesta seleção.</EssayEmpty>}
      {[...months].map(([month, rows]) => <section className="essay-history-month" key={month}>
        <h3>{month ? displayDate(month + "-01", { month: "long", year: "numeric" }) : "Sem data"}</h3>
        <ul>{rows.map((row) => {
          const score = essayTotal(row);
          return <li key={row.id}>
            <input type="checkbox" aria-label={`Selecionar ${essayLabel(row)}`} checked={selectedIds.includes(row.id)}
              onChange={(event) => setSelectedIds(event.target.checked ? [...selectedIds, row.id] : selectedIds.filter((id) => id !== row.id))} />
            <div><span>{essayLabel(row)} · {displayDate(row.date)}</span><strong>{row.theme}</strong></div>
            <div className="essay-row-status" data-corrected={score != null}><strong>{score == null ? "—" : `${fmt(score)} pts`}</strong><span>{score == null ? "Aguardando correção" : "Corrigida"}</span></div>
            <div className="essay-actions">
              <button className="button-secondary" type="button" onClick={() => setView(row)}>Abrir <ArrowUpRight size={15} /></button>
              <button className="button-secondary" type="button" aria-label={`Editar ${essayLabel(row)}`} onClick={() => start(row)}><Pencil size={16} /></button>
              <button className="button-secondary" type="button" aria-label={`${row.archived ? "Restaurar" : "Arquivar"} ${essayLabel(row)}`} onClick={() => updateRow(row, false)}><Archive size={16} /></button>
              <button className="button-secondary" type="button" aria-label={`Excluir ${essayLabel(row)}`} onClick={() => setDeleteTarget(row)}><Trash2 size={16} /></button>
            </div>
          </li>;
        })}</ul>
      </section>)}
      {pages > 1 && <nav className="essay-actions" aria-label="Páginas do histórico">
        <button className="button-secondary" type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Anterior</button>
        <span>{currentPage + 1} de {pages}</span>
        <button className="button-secondary" type="button" disabled={currentPage + 1 === pages} onClick={() => setPage(currentPage + 1)}>Próxima</button>
      </nav>}
    </section>

    <section className="essay-panel" aria-labelledby="essay-exports">
      <div className="essay-panel-head"><h2 id="essay-exports">Relatórios e exportação</h2>
        <span className="essay-muted">{selection.length} selecionadas</span></div>
      <div className="essay-actions">
        <button className="button-primary" type="button" disabled={!selection.length && !visible.length}
          onClick={() => generate(selection.length ? selection : visible,
            !selection.length || selection.length === visible.length && visible.every((row) => selectedIds.includes(row.id)) ? earlier : null)}><FileText size={17} /> Gerar relatório</button>
        <button className="button-secondary" type="button" disabled={!scope.length} onClick={() => generate(scope)}>Gerar de todas</button>
        {selection.length > 0 && <button className="button-secondary" type="button" onClick={() => setSelectedIds([])}>Limpar seleção</button>}
      </div>
    </section>

    {testAction && <Modal title={testAction === "add" ? "Inserir cinco redações de teste" : "Remover redações de teste"} onClose={closeTestAction} className="essay-modal">
      <div className="essay-record">
        <p>Jornada <strong>{objective}</strong></p>
        <p>{testAction === "add"
          ? "As cinco redações fictícias serão salvas nesta jornada e aparecem no histórico e nos gráficos. Você pode remover o conjunto depois."
          : "Só as redações marcadas como teste serão excluídas e desvinculadas dos simulados."}</p>
        <div className="essay-actions">
          <button className="button-secondary" type="button" onClick={closeTestAction}>Cancelar</button>
          <button className="button-primary" type="button" disabled={saving} onClick={() => {
            if (testAction === "add") {
              update((current) => addEssayTestRecords(current, today));
              setFilter(emptyEssayFilter);
              setOnlyTests(true);
              setPeriod("all");
              setPage(0);
            } else {
              const ids = new Set(testRecords.map((row) => row.id));
              update(removeEssayTestRecords);
              setSelectedIds((current) => current.filter((id) => !ids.has(id)));
              if (draft?.essay.testSample) { cache(undefined); setDraft(undefined); }
              setOnlyTests(false);
              setPage(0);
            }
            closeTestAction();
          }}>{testAction === "add" ? "Inserir 5 redações" : "Remover dados de teste"}</button>
        </div>
      </div>
    </Modal>}
    {settingsOpen && !testAction && <Modal title="Configurações de Redações" onClose={closeSettings} className="essay-modal">
      <EssayConfiguration initial={settings} drive={requestedEssayDrive(window.location.hash) || data.driveUrl || ""} categories={categories} onSave={(essaySettings, driveUrl) => {
        update((current) => ({ ...current, driveUrl, essaySettings: { ...essaySettings, nextNumber: current.essaySettings?.nextNumber } }));
        closeSettings(); setMessage("Configurações atualizadas.");
      }} />
    </Modal>}
    {editorOpen && draft && !report && <Modal title={`Registro · ${essayLabel(draft.essay)}`} className="essay-modal" onClose={() => setEditorOpen(false)}>
      <EssayEditor key={draft.essay.id} draft={draft} categories={categories} onChange={storeDraft} onSave={saveEssay} onReport={(row, grades) => generate([row], null, grades)} />
      <div className="essay-panel-head essay-draft-status">
        <span className="essay-muted">{storageIssue ? "Rascunho disponível apenas nesta tela." : "Rascunho salvo neste navegador."}</span>
        <button className="button-secondary" type="button" onClick={() => {
          if (window.confirm("Descartar as alterações deste rascunho?")) { cache(undefined); setDraft(undefined); setEditorOpen(false); }
        }}>Descartar rascunho</button>
      </div>
    </Modal>}
    {view && <Modal title={essayLabel(view)} className="essay-modal" onClose={() => setView(undefined)}>
      <div className="essay-record"><h3>{view.theme}</h3>
        <p>{displayDate(view.date)} · {essayTotal(view) ?? "Aguardando correção"}</p>
        <pre>{essayRecordText(view, categories).split("\n\n").slice(2).join("\n\n")}</pre>
        <div className="essay-actions"><button className="button-primary" type="button" onClick={() => { setView(undefined); start(view); }}>Editar redação</button>
          <button className="button-secondary" type="button" onClick={() => { setView(undefined); generate([view]); }}>Gerar relatório</button></div>
      </div>
    </Modal>}
    {deleteTarget && <Modal title={`Excluir ${essayLabel(deleteTarget)}?`} className="essay-modal" onClose={() => setDeleteTarget(undefined)}>
      <p>O registro será removido do histórico, dos gráficos e dos simulados vinculados.</p>
      <div className="essay-actions"><button className="button-secondary" type="button" onClick={() => setDeleteTarget(undefined)}>Cancelar</button>
        <button className="button-primary" type="button" onClick={() => updateRow(deleteTarget, true)}>Excluir redação</button></div>
    </Modal>}
    {report && <Modal title="Relatório de desempenho" className="essay-modal" onClose={() => setReport("")}>
      <div className="essay-report"><label>Relatório em texto simples<textarea rows={18} readOnly value={report} /></label>
        <div className="essay-actions">
          <button className="button-primary" type="button" onClick={() => void copy(report, "report")}><Copy size={17} /> Copiar relatório</button>
          <button className="button-secondary" type="button" onClick={() => {
            const url = URL.createObjectURL(new Blob([report], { type: "text/plain;charset=utf-8" }));
            const link = document.createElement("a");
            link.href = url; link.download = "relatorio-redacoes.txt"; link.click();
            window.setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}>Baixar .txt</button>
        </div>
        {modalMessage && <p role="status">{modalMessage}</p>}
      </div>
    </Modal>}
  </div>;
}
