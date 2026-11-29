import { PillarOrder } from "./PillarOrder";
import React, { useState } from "react";
import {
  Plus,
  Pencil,
  Play,
  ChevronDown,
  Trash2,
  Mountain,
} from "lucide-react";
import {
  BarChart,
  Bar,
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
import { chartTooltip } from "./AnalyticsView";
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
  subjects,
  seen,
  onUpdateSeen,
  onUpdateSubjects,
  onStartTopic,
}: {
  subjects: SubjectInfo[];
  seen: Record<string, boolean>;
  onUpdateSeen: (seen: Record<string, boolean>) => void;
  onUpdateSubjects: (subjects: SubjectInfo[]) => void;
  onStartTopic: (
    name: string,
    subject: string,
    level: number,
    area: StudyArea,
  ) => void;
}) {
  const [selected, setSelected] = useState(subjects[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [showChart, setShowChart] = useState(false);
  const [editing, setEditing] = useState<SubjectInfo | null>(null);
  const subject = subjects.find((s) => s.id === selected) ?? subjects[0];
  const levels = [...(subject?.levels ?? [])].sort((a, b) => a.level - b.level);
  const key = (s: SubjectInfo, level: number, name: string) =>
    `${s.id}::${level}::${name}`;
  const keys = (s: SubjectInfo) =>
    s.levels.flatMap((l) => l.sublevels.map((n) => key(s, l.level, n)));
  const allKeys = subjects.flatMap(keys);
  const totalSeen = allKeys.filter((k) => seen[k]).length;
  const selectedKeys = subject ? keys(subject) : [];
  const selectedSeen = selectedKeys.filter((k) => seen[k]).length;
  const progress = selectedKeys.length
    ? Math.round((selectedSeen / selectedKeys.length) * 100)
    : 0;
  const chart = subject
    ? levels.map((l) => ({
        level: l.level,
        title: l.title,
        name: `N${l.level}`,
        seen: l.sublevels.filter((n) => seen[key(subject, l.level, n)]).length,
        total: l.sublevels.length,
        percentage: l.sublevels.length
          ? Math.round(
              (l.sublevels.filter((n) => seen[key(subject, l.level, n)])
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
        title="Sua"
        accent="ascensão"
        description="Escolha uma matéria e acompanhe os degraus que já percorreu."
        action={
          <button
            className="button-secondary"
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
        }
      />
      <section className="metrics-grid three">
        <Metric label="Matérias na trilha" value={subjects.length} />
        <Metric
          label="Conteúdos vistos"
          value={`${totalSeen}/${allKeys.length}`}
        />
        <Metric
          label={subject ? `Progresso em ${subject.name}` : "Progresso"}
          value={`${progress}%`}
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
            <button
              className="button-secondary"
              onClick={() => setEditing(structuredClone(subject))}
            >
              <Pencil size={16} />
              Editar matéria
            </button>
          </div>
          <div className="surface-panel trail-summary ascent-trail">
            <div>
              <span className="ascent-kicker">
                <Mountain size={16} /> Subida por nível
              </span>
              <h2>{subject.name}</h2>
              <p>
                {selectedSeen} de {selectedKeys.length} conteúdos vistos
              </p>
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
              onClick={() => setShowChart(!showChart)}
            >
              {showChart ? "Fechar gráfico" : "Ver progresso por nível"}
              <ChevronDown size={16} />
            </button>
            {!search && chart.length > 0 && (
              <ol
                className="trail-ascent-steps"
                aria-label="Abra um nível da trilha"
              >
                {chart.map(({ level, title, seen, total }, index) => (
                  <li
                    key={level}
                    style={
                      { "--step-rise": `${index * 4}px` } as React.CSSProperties
                    }
                  >
                    <button
                      type="button"
                      className={
                        total && seen === total
                          ? "summited"
                          : seen > 0
                            ? "started"
                            : ""
                      }
                      aria-label={`Nível ${level}, ${title}, ${seen} de ${total} conteúdos vistos`}
                      onClick={() => {
                        const details = document.getElementById(
                          `trail-level-${level}`,
                        ) as HTMLDetailsElement | null;
                        if (!details) return;
                        details.open = true;
                        details
                          .querySelector("summary")
                          ?.focus({ preventScroll: true });
                        details.scrollIntoView({ block: "start" });
                      }}
                    >
                      <span>N{level}</span>
                      <small>
                        {seen}/{total}
                      </small>
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </div>
          {showChart && (
            <ChartPanel
              title={`Progresso por nível · ${subject.name}`}
              description="Conteúdos marcados como vistos em cada nível."
            >
              <div className="chart-frame">
                <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                  <BarChart
                    data={chart}
                    margin={{ left: -22, right: 12, top: 8, bottom: 8 }}
                  >
                    <CartesianGrid stroke="#29292f" vertical={false} />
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
                    <Bar
                      name="Conteúdos vistos"
                      dataKey="percentage"
                      fill="#ed3544"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={42}
                      isAnimationActive={false}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartPanel>
          )}
          <div className="trail-levels">
            {matches.length ? (
              matches.map((level, index) => (
                <details
                  className="trail-level"
                  id={`trail-level-${level.level}`}
                  key={`${subject.id}-${level.level}`}
                  open={!!search || index === 0}
                >
                  <summary>
                    <span className="level-number">
                      {String(level.level).padStart(2, "0")}
                    </span>
                    <span>
                      <strong>{level.title}</strong>
                      <small>
                        {
                          level.sublevels.filter(
                            (n) => seen[key(subject, level.level, n)],
                          ).length
                        }
                        /{level.sublevels.length} conteúdos vistos
                      </small>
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
                      .map((name) => (
                        <div className="trail-topic" key={name}>
                          <label>
                            <input
                              type="checkbox"
                              checked={!!seen[key(subject, level.level, name)]}
                              onChange={() =>
                                onUpdateSeen({
                                  ...seen,
                                  [key(subject, level.level, name)]:
                                    !seen[key(subject, level.level, name)],
                                })
                              }
                            />
                            <span>{name}</span>
                          </label>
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
                      ))}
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
          </div>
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
