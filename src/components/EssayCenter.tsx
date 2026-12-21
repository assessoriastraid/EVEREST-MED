import { useEffect, useMemo, useState } from "react";
import { Archive, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Copy, FileText, FolderOpen, History, MoreHorizontal, Pencil, Plus, Settings2, SlidersHorizontal, Target, Trash2, Trophy, TrendingUp } from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import type { Update } from "./Protocol";
import { dateKey, displayDate } from "../utils/dates";
import {
  competencies, driveFolder, emptyEssayFilter, essayCategoryList, essayLabel, essayParts, essayRange, essayReport, essayStats, essayRecordText,
  essayTotal, filterEssays, formatEssayNumber as fmt, normalizeEssayText, numberedEssays, partKeys, plannedEssayCount, previousEssayRange, requestedEssayDrive, requestedEssaySamples,
  type EssayCategory, type EssayFilter, type EssayRange, type EssaySettings, type NumberedEssay,
} from "../utils/essays";
import { Modal } from "./ui/WorkspaceUI";
import { type ChartPeriod } from "./ui/ChartPeriodPicker";
import { fromOrdinal, ordinal } from "../utils/journey";
import { essayAverageGap, essayChartRange, essayGoalProgress } from "../utils/essayDashboard";
import { AnimatedValue } from "./ui/AnimatedValue";
import { EssayEditor, type EssayEditorDraft } from "./EssayEditor";
import { EssayCompetencies, EssayDiagnosis, EssayEmpty, EssayEvolution } from "./EssayCharts";
import { addEssayTestRecords, removeEssayTestRecords } from "../utils/essayTestRecords";
import { enrichTestEssayDiagnostics } from "../utils/testJourney";
import { DateFilterField } from "./ui/DateFilterField";
import "./questions-tracker.css";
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
  const [period, setPeriod] = useState("custom");
  const [origin, setOrigin] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [filter, setFilter] = useState<EssayFilter>(emptyEssayFilter);
  const [showHistory, setShowHistory] = useState(false);
  const [openRowMenu, setOpenRowMenu] = useState<string | null>(null);
  const [chartPeriod, setChartPeriod] = useState<ChartPeriod | "all">("all");
  const [chartFrom, setChartFrom] = useState("");
  const [chartTo, setChartTo] = useState("");
  const [onlyTests, setOnlyTests] = useState(() => setupSamples && !!data.essays?.some((row) => row.testSample));
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(0);
  const records = useMemo(() => numberedEssays(data.essays), [data.essays]);
  const testRecords = records.filter((row) => row.testSample);
  const settings = data.essaySettings ?? {};
  const categories = useMemo(() => essayCategoryList(settings, records), [data.essaySettings, records]);
  const range = essayRange(period, today, from, to);
  const earlierRange = previousEssayRange(range, period);
  const scope = (onlyTests && testRecords.length ? testRecords : records).filter((row) =>
    origin === "all" || (origin === "mock" ? !!row.assessmentId : !row.assessmentId));
  const testScope = onlyTests && testRecords.length > 0;
  const analysisRows = (testScope ? testRecords : records).filter((row) => !row.archived);
  const chartRange: EssayRange = essayChartRange(chartPeriod, today, chartFrom, chartTo);
  const chartRows = analysisRows.filter((row) => (!chartRange.from || row.date >= chartRange.from) && (!chartRange.to || row.date <= chartRange.to));
  const chartStats = essayStats(chartRows, categories);
  const visible = filterEssays(scope, filter, range);
  const stats = essayStats(analysisRows, categories);
  const earlier = earlierRange && essayStats(filterEssays(scope, filter, earlierRange), categories);
  const selection = scope.filter((row) => selectedIds.includes(row.id));
  const nextNumber = Math.max(settings.nextNumber ?? 1, ...records.map((row) => row.number + 1));
  const folder = driveFolder(data.driveUrl ?? "");
  const pages = Math.ceil(visible.length / 12);
  const currentPage = Math.min(page, Math.max(0, pages - 1));
  const months = new Map<string, NumberedEssay[]>();

  useEffect(() => {
    if (!data.testSourceId || !data.essays?.some((row) => row.scores?.some((score) => score < 200) && !row.errors?.length &&
      ["Exercício da jornada de teste.", "Redação vinculada ao simulado de teste."].includes(row.notes))) return;
    update((current) => ({ ...current, essays: enrichTestEssayDiagnostics(current.essays) }));
  }, [data.testSourceId, data.essays, update]);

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
  const planned = plannedEssayCount(data.plan, settings) ?? settings.count;
  const bestEssay = stats.corrected.filter((row) => row.score === stats.best).at(-1);
  const distance = essayAverageGap(stats.average, settings.target);
  const pending = analysisRows.length - stats.corrected.length;
  const pendingEssay = analysisRows.find((row) => essayTotal(row) === null);
  const essayProgress = essayGoalProgress(analysisRows.length, planned);
  const chooseChartPeriod = (value: ChartPeriod | "all") => {
    if (value === "dates" && chartPeriod !== "dates") {
      setChartFrom(chartFrom || fromOrdinal(ordinal(today) - 29));
      setChartTo(chartTo || today);
    }
    setChartPeriod(value);
  };

  return <div className="essay-center">
    <header className="essay-hero">
      <div className="essay-hero-copy"><span className="section-eyebrow">EVERESTY · {objective}</span><h1>Redações <em>da jornada</em></h1><p>Escreva, envie para correção e acompanhe suas notas ao longo da jornada.</p></div>
      <div className="essay-hero-actions"><div className="essay-actions essay-primary-actions">
        <button className="button-primary" type="button" onClick={() => start()}><Plus size={18} /> Nova redação</button>
        {folder ? <a className="button-secondary essay-drive" href={folder} target="_blank" rel="noopener noreferrer"><FolderOpen size={17} /> Acessar Drive</a>
          : <button type="button" className="button-secondary" onClick={() => setSettingsOpen(true)}><FolderOpen size={17} /> Acessar Drive</button>}
        <button className="button-secondary" type="button" onClick={() => setSettingsOpen(true)}><Settings2 size={17} /> Drive e categorias</button>
      </div><div className="essay-report-actions"><span>RELATÓRIOS</span>
        <button className="button-secondary" type="button" disabled={!selection.length && !visible.length}
          onClick={() => generate(selection.length ? selection : visible,
            !selection.length || selection.length === visible.length && visible.every((row) => selectedIds.includes(row.id)) ? earlier : null)}><FileText size={17} /> Gerar relatório{selection.length ? ` (${selection.length})` : ""}</button>
        <button className="button-secondary" type="button" disabled={!records.some((row) => !row.archived)} onClick={() => generate(records.filter((row) => !row.archived))}><FileText size={17} /> Gerar de todas</button>
      </div></div>
    </header>
    {!!testRecords.length && <div className="essay-panel-head essay-panel">
      <span><strong>Redações de teste</strong> · <AnimatedValue value={testRecords.length} /></span>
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
    <section className="essay-chart-period essay-panel" aria-label="Período dos gráficos">
      <div><span className="section-eyebrow">PERÍODO DOS GRÁFICOS</span><h2>Escolha o período</h2><p>O período selecionado vale para notas, produção, competências e erros. O histórico continua completo.</p></div>
      <div className="essay-chart-period-controls dashboard-period" role="group" aria-label="Filtrar gráficos de redação por período">
        {(["all", 1, 7, 14, 30, "dates"] as const).map((value) => <button key={value} type="button" aria-pressed={chartPeriod === value} onClick={() => chooseChartPeriod(value)}>{value === "dates" && <CalendarDays size={15} aria-hidden="true" />}{value === "all" ? "Tudo" : value === 1 ? "Hoje" : value === "dates" ? "Datas" : `${value} dias`}</button>)}
      </div>
      {chartPeriod === "dates" && <div className="essay-chart-dates"><DateFilterField label="Data inicial" value={chartFrom} max={chartTo || today} onChange={(value) => { if (!value) return; setChartFrom(value); if (value > chartTo) setChartTo(value); }} /><DateFilterField label="Data final" value={chartTo} min={chartFrom} max={today} onChange={(value) => { if (!value) return; setChartTo(value); if (value < chartFrom) setChartFrom(value); }} /></div>}
      <p className="essay-period-summary">{chartPeriod === "all" ? "Toda a jornada" : `${displayDate(chartRange.from!)} — ${displayDate(chartRange.to!)}`} · {chartRows.length} {chartRows.length === 1 ? "redação" : "redações"} no período</p>
    </section>
    <section className="essay-section" aria-labelledby="essay-indicators">
      <div className="essay-panel-head"><div><span className="section-eyebrow">PANORAMA DA REDAÇÃO</span><h2 id="essay-indicators">Indicadores gerais</h2></div><span className="essay-muted">{testScope ? "Redações de teste" : "Toda a jornada"} · {analysisRows.length} registros</span></div>
      <dl className="essay-metrics">
        <div className="essay-metric-feature essay-metric-average"><dt><TrendingUp size={18} aria-hidden="true" /> Média geral</dt><dd><AnimatedValue value={fmt(stats.average)} /> <small>pts</small></dd><p>{stats.corrected.length} corrigidas de {analysisRows.length} redações realizadas</p></div>
        <div className="essay-metric-feature essay-metric-best"><dt><Trophy size={18} aria-hidden="true" /> Maior nota</dt><dd><AnimatedValue value={fmt(stats.best)} /> <small>pts</small></dd>{bestEssay && <button className="essay-metric-action" type="button" onClick={() => setView(bestEssay)}>Conferir redação <ArrowUpRight size={16} aria-hidden="true" /></button>}</div>
        <div className="essay-metric-feature essay-metric-target"><dt><Target size={18} aria-hidden="true" /> Meta de pontuação</dt><dd><AnimatedValue value={fmt(settings.target)} /> <small>pts</small></dd><p>Média das {stats.corrected.length} corrigidas <strong>{fmt(stats.average)} pts</strong></p>{distance != null && <span className="essay-metric-caption">{distance ? `Faltam ${fmt(distance)} pts para a média atingir a meta` : "Média atingiu a meta"}</span>}</div>
        <div className="essay-metric-feature essay-metric-volume"><dt><FileText size={18} aria-hidden="true" /> {testScope ? "Redações de teste" : "Meta de redações"}</dt><dd><AnimatedValue value={analysisRows.length} /> <small>{testScope ? "registros" : `de ${fmt(planned)} realizadas`}</small></dd>{!testScope && <><strong className="essay-metric-percent"><AnimatedValue value={essayProgress == null ? "—" : `${essayProgress}%`} /> da meta</strong><div className="essay-metric-track" role="progressbar" aria-label="Redações realizadas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, essayProgress ?? 0)}><i style={{ width: `${Math.min(100, essayProgress ?? 0)}%` }} /></div></>}<p>{testScope ? "Amostra separada dos dados da jornada" : `${settings.weekly != null ? `${settings.weekly} por semana` : "Meta semanal não definida"}${settings.monthly != null ? ` · ${settings.monthly} por mês` : ""}`}</p></div>
        <div className="essay-metric-compact"><dt><CheckCircle2 size={18} aria-hidden="true" /> Corrigidas</dt><dd><AnimatedValue value={stats.corrected.length} /> <small>de {analysisRows.length}</small></dd><p>Com nota registrada</p></div>
        <div className="essay-metric-compact essay-metric-pending"><dt><Clock3 size={18} aria-hidden="true" /> Aguardando correção</dt><dd><AnimatedValue value={pending} /></dd>{pendingEssay ? <button className="essay-metric-action" type="button" onClick={() => start(pendingEssay)}>Ir para correção <ArrowUpRight size={16} aria-hidden="true" /></button> : <p>Sem redações pendentes</p>}</div>
      </dl>
    </section>
    {(message || storageIssue) && <p role="status" className="essay-message">{storageIssue ? "O navegador não permitiu salvar o rascunho localmente." : message}</p>}

    <EssayEvolution stats={chartStats} rows={chartRows} settings={settings} range={chartRange} />
    <EssayCompetencies stats={chartStats} settings={settings} filter="" />
    <EssayDiagnosis stats={chartStats} category="" demo={!!data.testSourceId} />

    <section className="essay-history-panel question-history-panel surface-panel" aria-labelledby="essay-history">
      <header className="question-history-heading"><div><span className="section-eyebrow">REGISTROS DA JORNADA</span><h2 id="essay-history"><History size={23} aria-hidden="true" /> Histórico das redações</h2><p>Encontre redações por data, tema, origem, nota ou situação.</p></div>
        <button className="button-secondary" type="button" aria-expanded={showHistory} onClick={() => setShowHistory(!showHistory)}>{showHistory ? "Recolher" : "Abrir histórico"}</button>
      </header>
      {showHistory && <div className="question-history-content">
        <div className="question-history-filters essay-history-filters" aria-label="Filtrar histórico de redações">
          <div className="question-history-filter-title"><SlidersHorizontal size={17} aria-hidden="true" /><strong>Filtros</strong></div>
          <label>Origem<select value={origin} onChange={(event) => { setOrigin(event.target.value); setPage(0); }}><option value="all">Todas as redações</option><option value="independent">Independentes</option><option value="mock">De simulados</option></select></label>
          <label>Situação<select value={filter.status} onChange={(event) => changeFilter({ status: event.target.value })}><option value="">Todas as situações</option><option value="pending">Aguardando correção</option><option value="corrected">Corrigidas</option></select></label>
          <DateFilterField label="Data inicial" value={from} max={to || today} onChange={(value) => { setFrom(value); setPeriod("custom"); setPage(0); }} />
          <DateFilterField label="Data final" value={to} min={from} max={today} onChange={(value) => { setTo(value); setPeriod("custom"); setPage(0); }} />
          <label>Nota mínima<input type="number" min={0} max={filter.competence ? 200 : 1000} placeholder="0" value={filter.min} onChange={(event) => changeFilter({ min: event.target.value })} /></label>
          <label>Buscar<input type="search" placeholder="Tema ou número da redação" value={filter.query} onChange={(event) => changeFilter({ query: event.target.value })} /></label>
          <details className="essay-more-filters"><summary><SlidersHorizontal size={16} /> Mais filtros</summary><div className="essay-fields">
            <label>Nota máxima<input type="number" min={0} max={filter.competence ? 200 : 1000} value={filter.max} onChange={(event) => changeFilter({ max: event.target.value })} /></label>
            <label>Competência<select value={filter.competence} onChange={(event) => changeFilter({ competence: event.target.value, min: "", max: "" })}><option value="">Todas</option>{competencies.map((item, i) => <option value={i} key={item.title}>C{i + 1} · {item.title}</option>)}</select></label>
            <label>Categoria de erro<select value={filter.category} onChange={(event) => changeFilter({ category: event.target.value })}><option value="">Todas</option>{categories.map((item) => <option value={item.id} key={item.id}>{item.label}</option>)}</select></label>
            <label>Parte da redação<select value={filter.part} onChange={(event) => changeFilter({ part: event.target.value })}><option value="">Todas</option>{partKeys.map((key) => <option key={key} value={key}>{essayParts[key]}</option>)}</select></label>
            <label className="essay-check"><input type="checkbox" checked={filter.archived} onChange={(event) => changeFilter({ archived: event.target.checked })} /> Apenas arquivadas</label>
            <button className="button-secondary" type="button" onClick={() => { setFilter(emptyEssayFilter); setOrigin("all"); setPeriod("custom"); setFrom(""); setTo(""); setPage(0); }}>Limpar filtros</button>
          </div></details>
          {range.from && range.to && range.from > range.to && <p role="alert" className="essay-message">A data inicial deve vir antes da final.</p>}
        </div>
        <p className="question-history-count">{visible.length} de {scope.length} registros</p>
        {visible.length > 0 && <div className="essay-selection-bar"><button className="button-secondary" type="button" onClick={() => {
          const ids = visible.map((row) => row.id);
          setSelectedIds((current) => ids.every((id) => current.includes(id)) ? current.filter((id) => !ids.includes(id)) : [...new Set([...current, ...ids])]);
        }}>{visible.every((row) => selectedIds.includes(row.id)) ? "Desmarcar filtradas" : "Selecionar filtradas"}</button>{selection.length > 0 && <button className="button-secondary" type="button" onClick={() => setSelectedIds([])}>Limpar seleção ({selection.length})</button>}</div>}
        {months.size === 0 && <EssayEmpty>Nenhuma redação encontrada. Ajuste os filtros para ver outros registros.</EssayEmpty>}
        <div className="question-history essay-history-list">{[...months].flatMap(([, rows]) => rows).map((row) => {
          const score = essayTotal(row);
          const reached = score != null && (settings.target == null || score >= settings.target);
          return <article className="history-row question-history-row essay-history-row" key={row.id}>
            <div className="question-history-main"><strong className="question-history-topic">{row.theme}</strong><div className="question-history-meta"><span className="question-history-subject">{essayLabel(row)}</span><time dateTime={row.date}>{displayDate(row.date)}</time><span>{row.assessmentId ? `Simulado · ${data.assessments?.find((entry) => entry.id === row.assessmentId)?.name ?? "prova registrada"}` : "Independente"}</span></div><p className="question-history-context">{score == null ? "Aguardando correção" : row.archived ? "Arquivada" : "Correção registrada"}</p></div>
            <div className="question-history-score" data-reached={reached}><span><strong><AnimatedValue value={score == null ? "—" : fmt(score)} /></strong> de 1.000 pts</span><div className="question-history-score-track" aria-hidden="true"><i style={{ width: `${score == null ? 0 : score / 10}%` }} /></div></div>
            <div className="button-row essay-row-actions"><input type="checkbox" aria-label={`Selecionar ${essayLabel(row)}`} checked={selectedIds.includes(row.id)} onChange={(event) => setSelectedIds(event.target.checked ? [...selectedIds, row.id] : selectedIds.filter((id) => id !== row.id))} />
              <button className="button-secondary essay-open-action" type="button" onClick={() => setView(row)}>Abrir <ArrowUpRight size={15} aria-hidden="true" /></button>
              <button className="icon-button" type="button" aria-label={`Editar ${essayLabel(row)}`} onClick={() => start(row)}><Pencil size={16} /></button>
              <button className="icon-button" type="button" aria-label={`Mais ações para ${essayLabel(row)}`} aria-expanded={openRowMenu === row.id} onClick={() => setOpenRowMenu(openRowMenu === row.id ? null : row.id)}><MoreHorizontal size={18} /></button>
            </div>
            {openRowMenu === row.id && <div className="essay-row-menu"><button className="button-secondary" type="button" onClick={() => { updateRow(row, false); setOpenRowMenu(null); }}><Archive size={15} aria-hidden="true" /> {row.archived ? "Restaurar" : "Arquivar"}</button><button className="button-secondary essay-delete-action" type="button" onClick={() => { setDeleteTarget(row); setOpenRowMenu(null); }}><Trash2 size={15} aria-hidden="true" /> Excluir redação</button></div>}
          </article>;
        })}</div>
        {pages > 1 && <nav className="essay-actions" aria-label="Páginas do histórico"><button className="button-secondary" type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}>Anterior</button><span>{currentPage + 1} de {pages}</span><button className="button-secondary" type="button" disabled={currentPage + 1 === pages} onClick={() => setPage(currentPage + 1)}>Próxima</button></nav>}
      </div>}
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
