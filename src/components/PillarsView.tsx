import { PillarOrder } from "./PillarOrder";
import { AnimatedValue } from "./ui/AnimatedValue";
import React, { useState, type ReactNode } from "react";
import {
  Plus,
  Pencil,
  Play,
  ChevronDown,
  Trash2,
  Mountain,
  Target,
  FileUp,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import type { SubjectInfo } from "../data/subjectPillarsData";
import type { StudyArea } from "../types";
import {
  PageHeader,
  Metric,
  ChartPanel,
  EmptyState,
  Modal,
} from "./ui/WorkspaceUI";
import { chartTooltip } from "./ui/chartStyle";
import { ChartReveal } from "./ui/ChartReveal";
import { pillarContentKey, studyContentKey } from "../utils/pac";
import { activityContentKey } from "../utils/studyPlanActivities";
import { viewedPillarKeys } from "../utils/pillarProgress";
import type { StudyData } from "../hooks/useStudyData";
import { dateKey, displayDate } from "../utils/dates";
import { ordinal } from "../utils/journey";
const areas: StudyArea[] = [
  "Geral",
  "Ciências da Natureza",
  "Matemática",
  "Ciências Humanas",
  "Linguagens",
  "Inglês",
  "Redação",
  "Macetes & Estratégia",
];
export function PillarsView({
  objective,
  subjects,
  seen,
  deadline,
  mastered,
  activities,
  topics,
  onUpdateSeen,
  onUpdateSubjects,
  onStartTopic,
  onManageContents,
  importOpen,
  onToggleImport,
  importPanel,
  showChart,
  onToggleChart,
}: {
  objective: string;
  subjects: SubjectInfo[];
  seen: Record<string, boolean>;
  deadline?: string;
  mastered: ReadonlySet<string>;
  activities: StudyData["activities"];
  topics: StudyData["topics"];
  onUpdateSeen: (seen: Record<string, boolean>) => void;
  onUpdateSubjects: (subjects: SubjectInfo[]) => void;
  onStartTopic: (
    name: string,
    subject: string,
    level: number,
    area: StudyArea,
  ) => void;
  onManageContents: () => void;
  importOpen: boolean;
  onToggleImport: () => void;
  importPanel: ReactNode;
  showChart: boolean;
  onToggleChart: () => void;
}) {
  const [selected, setSelected] = useState(subjects[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<SubjectInfo | null>(null);
  const plannedByContent = new Map<string, NonNullable<StudyData["activities"]>>();
  for (const activity of activities ?? []) {
    const contentKey = activityContentKey(activity, topics);
    if (!contentKey) continue;
    plannedByContent.set(contentKey, [...(plannedByContent.get(contentKey) ?? []), activity]);
  }
  const subject = subjects.find((s) => s.id === selected) ?? subjects[0];
  const levels = [...(subject?.levels ?? [])].sort((a, b) => a.level - b.level);
  const key = pillarContentKey;
  const keys = (s: SubjectInfo) =>
    s.levels.flatMap((l) => l.sublevels.map((n) => key(s, l.level, n)));
  const allKeys = subjects.flatMap(keys);
  const viewed = viewedPillarKeys(subjects, seen, activities, topics);
  const totalSeen = allKeys.filter((k) => viewed.has(k)).length;
  const selectedKeys = subject ? keys(subject) : [];
  const selectedSeen = selectedKeys.filter((k) => viewed.has(k)).length;
  const progress = selectedKeys.length
    ? Math.round((selectedSeen / selectedKeys.length) * 100)
    : 0;
  const weeksRemaining = deadline
    ? Math.max(1, Math.ceil(Math.max(0, ordinal(deadline) - ordinal(dateKey())) / 7))
    : 12;
  const weeklyTarget = Math.ceil(Math.max(0, selectedKeys.length - selectedSeen) / weeksRemaining);
  const chart = subject
    ? levels.map((l) => ({
        level: l.level,
        title: l.title,
        name: `N${l.level}`,
        seen: l.sublevels.filter((n) => viewed.has(key(subject, l.level, n))).length,
        total: l.sublevels.length,
        percentage: l.sublevels.length
          ? Math.round(
              (l.sublevels.filter((n) => viewed.has(key(subject, l.level, n)))
                .length /
                l.sublevels.length) *
                100,
            )
          : 0,
      }))
    : [];
  const matches = levels.filter(
    (l) =>
      !search ||
      [l.title, ...l.sublevels].some((t) =>
        t.toLowerCase().includes(search.toLowerCase()),
      ),
  );
  const save = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editing?.name.trim()) return;
    const clean = {
      ...editing,
      name: editing.name.trim(),
      levels: editing.levels.map((l) => ({
        ...l,
        title: l.title.trim() || `Nível ${l.level}`,
        sublevels: [
          ...new Set(l.sublevels.map((n) => n.trim()).filter(Boolean)),
        ],
      })),
    };
    onUpdateSubjects(
      subjects.some((s) => s.id === editing.id)
        ? subjects.map((s) => (s.id === editing.id ? clean : s))
        : [...subjects, clean],
    );
    setSelected(clean.id);
    setEditing(null);
  };
  return (
    <div className="screen-stack">
      <PageHeader
        eyebrow={`EVERESTY · ${objective}`}
        title="Pilares"
        accent="de aprendizado"
        description="Estruture matérias, organize subpilares e acompanhe o domínio do conteúdo."
        action={<div className="pillar-header-actions">
          <button
            className="button-primary"
            onClick={() =>
              setEditing({
                id: crypto.randomUUID(),
                name: "",
                area: "Geral",
                iconName: "BookOpen",
                levels: Array.from({ length: 10 }, (_, i) => ({
                  level: i + 1,
                  title: "Pilar " + String(i + 1).padStart(2, "0"),
                  desc: "",
                  sublevels: [],
                })),
              })
            }
          >
            <Plus size={16} />
            Adicionar matéria
          </button>
          <button
            className="button-secondary"
            disabled={!subject}
            onClick={() => subject && setEditing(structuredClone(subject))}
          >
            <Pencil size={16} />
            Editar matéria
          </button>
          <button className="button-secondary" onClick={onManageContents}>
            Gerenciar conteúdos
          </button>
          <button
            type="button"
            className="button-secondary"
            aria-expanded={importOpen}
            aria-controls="curriculum-import"
            onClick={onToggleImport}
          >
            <FileUp size={16} aria-hidden="true" />
            Importação inteligente
          </button>
        </div>}
      />
      <div hidden={!importOpen}>{importPanel}</div>
      <section className="metrics-grid three">
        <Metric label="Matérias na trilha" value={subjects.length} visual={<div className="pillar-subject-markers" role="img" aria-label={`${subjects.length} matérias cadastradas`}>{Array.from({ length: Math.max(4, Math.min(12, subjects.length)) }, (_, index) => <i key={index} data-filled={index < subjects.length} />)}</div>} />
        <Metric
          label="Conteúdos vistos"
          value={`${totalSeen}/${allKeys.length}`}
          visual={<div className="metric-progress-mini" role="img" aria-label={`${allKeys.length ? Math.round(totalSeen / allKeys.length * 100) : 0}% dos conteúdos vistos`}><i style={{ width: `${allKeys.length ? totalSeen / allKeys.length * 100 : 0}%` }} /></div>}
        />
        <Metric
          label={subject ? `Progresso em ${subject.name}` : "Progresso"}
          value={`${progress}%`}
          visual={<div className="metric-progress-mini" role="img" aria-label={`${progress}% de progresso nesta matéria`}><i style={{ width: `${progress}%` }} /></div>}
        />
      </section>
      {!subject ? (
        <EmptyState title="Sua trilha ainda está vazia">
          Adicione uma matéria para organizar os conteúdos por nível.
        </EmptyState>
      ) : (
        <>
          <div className="surface-panel trail-controls workbench-light">
            <label>
              Matéria
              <select
                value={subject.id}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setSearch("");
                }}
              >
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Buscar na matéria
              <input
                type="search"
                placeholder="Digite o nome do conteúdo"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </label>
          </div>
          <div className="surface-panel trail-summary ascent-trail">
            <div>
              <span className="ascent-kicker">
                <Mountain size={16} /> Subida por nível
              </span>
              <h2>{subject.name}</h2>
              <p><AnimatedValue value={selectedSeen} /> de {selectedKeys.length} conteúdos vistos</p>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`Conteúdos vistos em ${subject.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
            >
              <span style={{ width: `${progress}%` }} />
            </div>
            <button
              className="button-secondary"
              aria-expanded={showChart}
              onClick={onToggleChart}
            >
              {showChart ? "Fechar gráfico" : "Ver progresso por nível"}
              <ChevronDown size={16} />
            </button>
          </div>
          {showChart && (
            <ChartPanel
              title={`Progresso por nível · ${subject.name}`}
              description="Conteúdos marcados como vistos ou concluídos no plano em cada nível."
            >
              <ChartReveal className="chart-frame">{(animate) =>
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <AreaChart
                    data={chart}
                    margin={{ left: -22, right: 12, top: 8, bottom: 8 }}
                  >
                    <defs>
                      <linearGradient id="pillarProgress" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#d71631" stopOpacity={.72} />
                        <stop offset="100%" stopColor="#211016" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid stroke="rgba(255,255,255,.12)" vertical={false} />
                    <XAxis
                      dataKey="name"
                      interval={0}
                      tick={{ fill: "#a4a4b2", fontSize: 10 }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      unit="%"
                      tick={{ fill: "#a4a4b2", fontSize: 10 }}
                    />
                    <Tooltip
                      {...chartTooltip}
                      formatter={(value) => [`${value}%`, "Conteúdos vistos"]}
                    />
                    <Area
                      name="Conteúdos vistos"
                      dataKey="percentage"
                      type="monotone"
                      stroke="#e51b32"
                      strokeWidth={3}
                      fill="url(#pillarProgress)"
                      isAnimationActive={animate}
                      animationDuration={1100}
                      animationEasing="ease-out"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              }</ChartReveal>
            </ChartPanel>
          )}
          <section className="surface-panel pillar-weekly-target" aria-label="Meta semanal de domínio">
            <h2><Target size={22} aria-hidden="true" /> Meta semanal de domínio</h2>
            <div className="pillar-weekly-result"><strong><AnimatedValue value={weeklyTarget} /></strong><b>conteúdos por semana</b></div>
            <small>{deadline ? `Ritmo para concluir ${subject.name} até ${displayDate(deadline)} · ${weeksRemaining} semanas restantes.` : `Ritmo estimado para concluir ${subject.name} em 12 semanas.`}</small>
          </section>
          <ChartReveal className="trail-levels" mountOnEnter={false}>{() => <>
            {matches.length ? (
              matches.map((level) => (
                <details
                  className="trail-level"
                  id={`trail-level-${level.level}`}
                  key={`${subject.id}-${level.level}`}
                  open={!!search}
                >
                  <summary>
                    <span className="level-number">
                      {String(level.level).padStart(2, "0")}
                    </span>
                    <span>
                      <strong>{level.title}</strong>
                      {(() => {
                        const completed = level.sublevels.filter(
                          (n) => viewed.has(key(subject, level.level, n)),
                        ).length;
                        const levelProgress = level.sublevels.length
                          ? Math.round((completed / level.sublevels.length) * 100)
                          : 0;
                        return <span className="pillar-level-progress">
                          <i><b style={{ width: `${levelProgress}%` }} /></i>
                          <small><AnimatedValue value={`${levelProgress}%`} /> concluído · <AnimatedValue value={completed} /> conteúdos</small>
                        </span>;
                      })()}
                    </span>
                    <ChevronDown size={17} />
                  </summary>
                  <div className="level-content">
                    {level.desc && <p>{level.desc}</p>}
                    {level.sublevels
                      .filter(
                        (name) =>
                          !search ||
                          name.toLowerCase().includes(search.toLowerCase()) ||
                          level.title
                            .toLowerCase()
                            .includes(search.toLowerCase()),
                      )
                      .map((name) => {
                        const plans = plannedByContent.get(studyContentKey(subject.name, name)) ?? [];
                        const pending = plans.filter((activity) => !activity.done).sort((a, b) => a.date.localeCompare(b.date))[0];
                        const done = plans.some((activity) => activity.done);
                        return (
                        <div className="trail-topic" key={name}>
                          <label>
                            <input
                              type="checkbox"
                              checked={viewed.has(key(subject, level.level, name))}
                              disabled={done}
                              title={done ? "Concluído no plano de estudos" : undefined}
                              onChange={() =>
                                onUpdateSeen({
                                  ...seen,
                                  [key(subject, level.level, name)]:
                                    !seen[key(subject, level.level, name)],
                                })
                              }
                            />
                            <small className="trail-topic-number">{String(level.sublevels.indexOf(name) + 1).padStart(2, "0")}</small>
                            <span className="trail-topic-name">{name}</span>
                          </label>
                          <div className="trail-topic-actions">
                          {done && <small className="pillar-plan-status" data-status="done">Feito no plano</small>}
                          {pending && <small className="pillar-plan-status" data-status="pending">Planejado · {displayDate(pending.date, { day: "2-digit", month: "2-digit" })}</small>}
                          {!done && !pending && <small className="pillar-plan-status" data-status="none">Sem plano</small>}
                          {mastered.has(studyContentKey(subject.name, name)) && <small className="pillar-pac-mastered">Dominado</small>}
                          <button
                            className="button-secondary compact"
                            onClick={() =>
                              onStartTopic(
                                name,
                                subject.name,
                                level.level,
                                subject.area,
                              )
                            }
                          >
                            <Play size={14} />
                            Estudar
                          </button>
                          </div>
                        </div>
                      );})}
                    {!level.sublevels.length && (
                      <p>
                        Este nível ainda não tem conteúdos. Você pode
                        adicioná-los em “Editar matéria”.
                      </p>
                    )}
                  </div>
                </details>
              ))
            ) : (
              <EmptyState title="Nenhum conteúdo encontrado">
                Tente buscar por outro termo.
              </EmptyState>
            )}
          </>}</ChartReveal>
        </>
      )}
      {editing && (
        <Modal
          title={
            subjects.some((s) => s.id === editing.id)
              ? "Editar matéria"
              : "Adicionar matéria"
          }
          onClose={() => setEditing(null)}
        >
          <form className="app-form" onSubmit={save}>
            <label>
              Nome da matéria
              <input
                required
                maxLength={100}
                value={editing.name}
                onChange={(e) =>
                  setEditing({ ...editing, name: e.target.value })
                }
              />
            </label>
            <label>
              Área
              <select
                value={editing.area}
                onChange={(e) =>
                  setEditing({ ...editing, area: e.target.value as StudyArea })
                }
              >
                {areas.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
            <div className="level-editors">
              {editing.levels.map((l, i) => (
                <details key={l.level} open={i === 0}>
                  <summary>
                    Nível {l.level} · {l.title || "Novo nível"}
                  </summary>
                  <label>
                    Título
                    <input
                      value={l.title}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          levels: editing.levels.map((v, j) =>
                            j === i ? { ...v, title: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Descrição
                    <input
                      value={l.desc}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          levels: editing.levels.map((v, j) =>
                            j === i ? { ...v, desc: e.target.value } : v,
                          ),
                        })
                      }
                    />
                  </label>
                  <label>
                    Conteúdos (um por linha)
                    <textarea
                      rows={5}
                      value={l.sublevels.join("\n")}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          levels: editing.levels.map((v, j) =>
                            j === i
                              ? { ...v, sublevels: e.target.value.split("\n") }
                              : v,
                          ),
                        })
                      }
                    />
                  </label>
                  <PillarOrder
                    names={l.sublevels}
                    move={(from, to) => {
                      const sublevels = [...l.sublevels];
                      sublevels.splice(to, 0, sublevels.splice(from, 1)[0]);
                      setEditing({
                        ...editing,
                        levels: editing.levels.map((v, j) =>
                          j === i ? { ...v, sublevels } : v,
                        ),
                      });
                    }}
                  />
                  <button
                    type="button"
                    className="button-secondary danger"
                    onClick={() => {
                      if (
                        confirm(
                          "Remover este nível e seus conteúdos da trilha?",
                        )
                      )
                        setEditing({
                          ...editing,
                          levels: editing.levels.filter((_, j) => j !== i),
                        });
                    }}
                  >
                    <Trash2 size={14} />
                    Remover nível
                  </button>
                </details>
              ))}
            </div>
            <button
              type="button"
              className="button-secondary"

              onClick={() =>
                setEditing({
                  ...editing,
                  levels: [
                    ...editing.levels,
                    {
                      level:
                        Math.max(0, ...editing.levels.map((l) => l.level)) + 1,
                      title: "Novo nível",
                      desc: "",
                      sublevels: [],
                    },
                  ],
                })
              }
            >
              <Plus size={15} />
              Adicionar nível
            </button>
            <div className="form-actions">
              {subjects.some((s) => s.id === editing.id) && (
                <button
                  type="button"
                  className="button-secondary danger"
                  onClick={() => {
                    if (
                      confirm(`Excluir a matéria ${editing.name} da trilha?`)
                    ) {
                      onUpdateSubjects(
                        subjects.filter((s) => s.id !== editing.id),
                      );
                      setEditing(null);
                    }
                  }}
                >
                  Excluir matéria
                </button>
              )}
              <button
                type="button"
                className="button-secondary"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </button>
              <button className="button-primary" type="submit">
                Salvar matéria
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
