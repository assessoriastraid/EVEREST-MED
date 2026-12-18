import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Angry,
  CalendarDays,
  CheckCircle2,
  Flame,
  Focus,
  Frown,
  Smile,
  TrendingUp,
  Trophy,
} from "lucide-react";
import type { StudyData } from "../hooks/useStudyData";
import { moduleEnabled, type LearningGoalConfig } from "../utils/learningGoals";
import type { Update } from "./Protocol";
import { FrequencyFlameIcon } from "./FrequencyFlameIcon";
import { MetricVisual } from "./MetricVisual";
import { GoalRadar } from "./GoalRadar";
import { AnimatedValue } from "./ui/AnimatedValue";
import { ChartReveal } from "./ui/ChartReveal";
import { Modal } from "./ui/WorkspaceUI";
import {
  attendance,
  capacity,
  fromOrdinal,
  indicators,
  ordinal,
  weekday,
  weekdays,
  type Plan,
} from "../utils/journey";
import { dateKey, displayDate } from "../utils/dates";
import { activeEssays, essayLabel, essayTotal } from "../utils/essays";
import { resolvedMetrics } from "../utils/learningMetricValues";
const fmt = (n: number | null) =>
  n === null ? "—" : n.toLocaleString("pt-BR", { maximumFractionDigits: 1 });
const moodOptions = [
  { value: 1, label: "Puto", icon: Angry, color: "#ff2440" },
  { value: 2, label: "Desanimado", icon: Frown, color: "#b92a43" },
  { value: 3, label: "De boa", icon: Smile, color: "#a54559" },
  { value: 4, label: "Focado", icon: Focus, color: "#d44345" },
  { value: 5, label: "Determinado", icon: Flame, color: "#f08032" },
] as const;
export function Metrics({ data, config }: { data: StudyData; config?: LearningGoalConfig }) {
  const m = indicators(data);
  const scoreMetric = config?.templateId !== "enem" && config ? resolvedMetrics(config, data).find(({ metric, value, targetComparable }) =>
    metric.kind === "quantitative" && metric.source.kind === "module" &&
    metric.source.field.startsWith("score") && typeof value === "number" &&
    targetComparable && metric.target !== undefined && metric.target > 0) : undefined;
  const idv = config && config.templateId !== "enem"
    ? scoreMetric && typeof scoreMetric.value === "number" && scoreMetric.metric.kind === "quantitative"
      ? 100 * scoreMetric.value / scoreMetric.metric.target!
      : null
    : m.idv;
  const idvTarget = config && config.templateId !== "enem"
    ? scoreMetric?.metric.kind === "quantitative" ? scoreMetric.metric.target : undefined
    : data.targetScore;
  const rows = [
    {
      sig: "IDV",
      name: "Índice de Desempenho Validado",
      value: idv,
      unit: "%",
      text: "Último resultado de avaliação na unidade da meta ÷ meta × 100.",
      featured: true,
    },
    {
      sig: "MA",
      name: "Motor de Ascensão · horas necessárias",
      value: m.estimate,
      unit: "h",
      text: "Carga preliminar para os ciclos restantes. Duração do ciclo × tentativas estimadas por complexidade.",
    },
    {
      sig: "IVT",
      name: "Viabilidade temporal do plano",
      value: config && !data.plan?.end ? null : m.ivt,
      unit: "%",
      text: "100 × horas futuras disponíveis ÷ carga estimada.",
    },
    {
      sig: "RDA",
      name: "Ritmo de domínio · meta semanal",
      value: m.rda,
      unit: "/sem",
      text: "Subpilares restantes ÷ semanas de estudo equivalentes.",
    },
    {
      sig: "IPC",
      name: config?.mode === "habilidade" ? "Índice de Prontidão para Domínio" : "Índice de Preparação Competitiva",
      value: m.ipc,
      unit: "/200",
      text: "200 × peso dos conteúdos com última validação aprovada ÷ peso do currículo.",
    },
  ];
  const visible = rows.filter(({ sig }) => !config || sig === "IDV"
    ? !config || moduleEnabled(config, "mocks") || moduleEnabled(config, "evaluations") || moduleEnabled(config, "essays")
    : moduleEnabled(config, "method"));
  if (!visible.length) return null;
  return (
    <section className="journey-indicators" aria-label="Indicadores da jornada">
      <div className="journey-indicators-heading">
        <span className="section-eyebrow">VISÃO DA JORNADA</span>
        <h2>Seus indicadores</h2>
      </div>
    <div className="journey-numbers">
      {visible.map(({ sig, name, value, unit, text, featured }) => (
        <details key={sig} className={featured ? "metric-featured" : ""}>
          <summary>
            <span className="metric-sig">{sig}</span>
            {featured && <span className="metric-priority">Principal</span>}
            <span className="metric-name">{name}</span>
            <strong>
              <AnimatedValue value={sig === "IVT" && value !== null && value > 200 ? ">200" : value !== null && value > 0 && value < .1 ? "<0,1" : fmt(value)} />{" "}
              <small>{value != null ? unit : ""}</small>
            </strong>
            <ChartReveal className="metric-chart-reveal" mountOnEnter={false}>{() =>
              <MetricVisual kind={sig as "MA" | "IVT" | "RDA" | "IPC" | "IDV"} value={value} data={data} availableHours={data.plan?.end && m.time ? m.time.minutes / 60 : null} targetScore={idvTarget} targetUnit={scoreMetric?.metric.kind === "quantitative" ? scoreMetric.metric.unit : data.targetUnit} mode={config?.mode} />
            }</ChartReveal>
            {featured && <span className="achievement-sheen" aria-hidden="true" />}
          </summary>
          <p>{text}</p>
          {sig === "IDV" && (scoreMetric?.metric.label || config?.templateId === "enem" && m.idvSource) && <p>Fonte · {scoreMetric?.metric.label ?? m.idvSource}</p>}
          {sig === "MA" && data.essayModuleEnabled && m.essay.weeklyLeft != null && <p>Redações restantes na meta semanal · {m.essay.weeklyLeft}</p>}
          {value == null && <p>Aguardando registros.</p>}
        </details>
      ))}
    </div>
    </section>
  );
}
export function Overview({
  data,
  objective,
  name,
  update,
  config,
}: {
  data: StudyData;
  objective: string;
  name?: string;
  update: Update;
  config?: LearningGoalConfig;
}) {
  const today = dateKey(),
    a = attendance(data),
    checked = data.attendanceHistory[today] === "present";
  const [mood, setMood] = useState(data.moods?.[today] ?? 3);
  const [editingFrequency, setEditingFrequency] = useState(false);
  const [frequencyMonth, setFrequencyMonth] = useState(today.slice(0, 7));
  const heroRef = useRef<HTMLElement>(null);
  const frequencyRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !window.IntersectionObserver) return;
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-entered", "true");
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.08, rootMargin: "0px 0px -8% 0px" });
    for (const node of [heroRef.current, frequencyRef.current]) if (node) observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const moodConfirmed = data.moods?.[today] === mood;
  const daysLeft = data.plan?.end
    ? Math.max(0, ordinal(data.plan.end) - ordinal(today))
    : null;
  const levelProgress = a.level === 11
    ? 100
    : Math.max(0, Math.min(100, ((3 - (a.next ?? 0) + 1) / 3) * 100));
  const visualStyle = { "--frequency-level": a.level } as CSSProperties;
  const monthStart = ordinal(`${frequencyMonth}-01`);
  const monthDays = Array.from({ length: 31 }, (_, index) => fromOrdinal(monthStart + index)).filter((day) => day.startsWith(frequencyMonth));
  const frequencyStart = data.plan?.start ?? today;
  return (
    <div className="screen-stack">
      <header ref={heroRef} className="v1-hero home-ascension-hero" style={visualStyle}>
        <div className="v1-hero-copy">
          <span className="v1-hero-kicker">VISÃO GERAL · {objective}</span>
          <h1>Próxima<br /><em>sessão.</em></h1>
          <p>{name ? `Olá, ${name}. Continue sua jornada para ${objective}.` : `Continue sua jornada para ${objective}.`}</p>
        </div>
        <div className="frequency-hero-visual">
          <FrequencyFlameIcon level={a.level} />
          <div className="frequency-hero-copy">
            <small>EVOLUÇÃO DA FREQUÊNCIA</small>
            <strong>NÍVEL <AnimatedValue value={a.level} /></strong>
            <span>{a.stage}</span>
            <div className="frequency-level-progress" aria-label={`${Math.round(levelProgress)}% do nível atual`}>
              <i style={{ width: `${levelProgress}%` }} />
            </div>
            <p className="frequency-motto">Mantenha a chama sempre acesa.</p>
          </div>
          <div className="frequency-actions"><button
            className="frequency-register"
            disabled={checked && mood === (data.moods?.[today] ?? 0)}
            onClick={() =>
              update((c) => ({
                ...c,
                attendanceHistory: { ...c.attendanceHistory, [today]: "present" },
                moods: { ...c.moods, [today]: mood },
              }))
            }
          >
            <CheckCircle2 size={18} aria-hidden="true" />
            {checked ? "Frequência registrada" : "Registrar frequência"}
          </button><button className="frequency-edit" type="button" onClick={() => setEditingFrequency(true)}>Editar frequência</button></div>
        </div>
        <div className="journey-deadline">
          <CalendarDays aria-hidden="true" />
          <span>{daysLeft === null ? "Prazo" : "Faltam"}</span>
          <strong><AnimatedValue value={daysLeft ?? "—"} /></strong>
          <p>{daysLeft === null ? "para sua jornada" : config?.mode === "prova" ? "dias até a prova" : "dias para sua meta"}</p>
          <small>{data.plan?.end ? displayDate(data.plan.end) : "Defina um prazo em Usuário"}</small>
        </div>
      </header>
      <section ref={frequencyRef} className="v1-panel frequency-command" style={visualStyle}>
        <div className="frequency-section-heading">
          <div>
            <span className="section-eyebrow">DISCIPLINA GERA EVOLUÇÃO REAL</span>
            <h2>Sua frequência</h2>
          </div>
          <span className="frequency-cycle">Ciclo de 33 dias · 11 níveis</span>
        </div>
        <div className="frequency-stats">
          <article className="frequency-record">
            <span className="achievement-sheen" aria-hidden="true" />
            <div className="frequency-record-head">
              <span className="frequency-record-icon"><Trophy aria-hidden="true" /></span>
              <span className="frequency-record-kicker">MELHOR MARCA</span>
            </div>
            <span>Seu recorde</span>
            <strong><AnimatedValue value={a.best} /><small>{a.best === 1 ? " dia" : " dias"}</small></strong>
          </article>
          <article>
            <Flame aria-hidden="true" />
            <span>Sequência atual</span>
            <strong><AnimatedValue value={a.current} /><small>{a.current === 1 ? " dia" : " dias"}</small></strong>
          </article>
          <article>
            <CheckCircle2 aria-hidden="true" />
            <span>Presenças</span>
            <strong><AnimatedValue value={a.total} /></strong>
          </article>
          <article className="frequency-next">
            <span className="frequency-next-icon"><TrendingUp aria-hidden="true" /></span>
            <span>{a.next === null ? "Manutenção" : "Próximo nível"}</span>
            <strong><AnimatedValue value={a.next === null ? "Ativo" : a.next} /><small>{a.next === null ? "" : a.next === 1 ? " dia" : " dias"}</small></strong>
            {a.next !== null && <div className="frequency-next-track" aria-label={`${Math.round(levelProgress)}% do nível atual`}><i style={{ width: `${levelProgress}%` }} /></div>}
          </article>
        </div>
        <fieldset className="mood-selector" style={{ "--selected-mood": moodOptions[mood - 1]?.color } as CSSProperties}>
          <legend>Como você está hoje?</legend>
          <div className="mood-options">
            {moodOptions.map(({ value, label, icon: Icon, color }) => (
              <button
                type="button"
                key={value}
                className={mood === value ? "active" : ""}
                style={{ "--mood-color": color } as CSSProperties}
                onClick={() => setMood(value)}
                aria-pressed={mood === value}
              >
                <Icon size={19} strokeWidth={1.8} />
                <span>{label}</span>
              </button>
            ))}
          </div>
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            value={mood}
            aria-label={`Estado atual: ${moodOptions[mood - 1]?.label}`}
            onChange={(event) => setMood(Number(event.target.value))}
          />
          <div className="mood-confirm-row">
            <output>{moodOptions[mood - 1]?.label}</output>
            <button type="button" className="mood-confirm-button" disabled={moodConfirmed} onClick={() =>
              update((current) => ({ ...current, moods: { ...current.moods, [today]: mood } }))
            }>
              <CheckCircle2 size={17} aria-hidden="true" />
              {moodConfirmed ? "Estado mental confirmado" : "Confirmar estado mental"}
            </button>
          </div>
        </fieldset>
        <p className="frequency-rule">Perdeu um dia obrigatório? A sequência reinicia no nível 1. No nível 11, mantenha a constância para permanecer lendário.</p>
      </section>
      {(!config || config.templateId === "enem"
        ? !config || moduleEnabled(config, "mocks") || moduleEnabled(config, "evaluations") || moduleEnabled(config, "essays")
        : moduleEnabled(config, "method")) && <GoalRadar data={data} config={config} />}
      {(!config || moduleEnabled(config, "method")) && <GoalRadar data={data} config={config} scope="subjects" />}
      <Metrics data={data} config={config} />
      {editingFrequency && <Modal title="Editar frequência" onClose={() => setEditingFrequency(false)} className="frequency-editor-modal">
        <p>Toque em um dia para alternar entre ativo e inativo. Os dias futuros ficam disponíveis quando chegarem.</p>
        <label className="frequency-month-label">Mês <input type="month" min={frequencyStart.slice(0, 7)} max={today.slice(0, 7)} value={frequencyMonth} onChange={(event) => setFrequencyMonth(event.target.value)} /></label>
        <div className="frequency-editor-grid" role="group" aria-label="Dias da frequência">
          {monthDays.map((day) => {
            const available = day >= frequencyStart && day <= today;
            const active = data.attendanceHistory[day] === "present";
            return <button key={day} type="button" data-status={!available ? "outside" : active ? "present" : "absent"} disabled={!available}
              aria-label={`${displayDate(day)} · ${!available ? "fora do período" : active ? "ativo" : "inativo"}`}
              aria-pressed={active}
              onClick={() => update((current) => ({ ...current, attendanceHistory: { ...current.attendanceHistory, [day]: active ? "absent" : "present" } }))}>
              <small>{new Intl.DateTimeFormat("pt-BR", { weekday: "short" }).format(new Date(`${day}T12:00:00`)).replace(".", "")}</small>
              <strong>{day.slice(-2)}</strong>
              <span>{!available ? "—" : active ? "Ativo" : "Inativo"}</span>
            </button>;
          })}
        </div>
        <div className="frequency-editor-legend"><span><i data-status="present" /> Ativo</span><span><i data-status="absent" /> Inativo</span></div>
      </Modal>}
    </div>
  );
}
export function Calendar({
  data,
  update,
}: {
  data: StudyData;
  update: Update;
}) {
  const [day, setDay] = useState(dateKey()),
    [title, setTitle] = useState(""),
    [topic, setTopic] = useState(""),
    [editing, setEditing] = useState(""),
    [kind, setKind] = useState("estudo"),
    [minutes, setMinutes] = useState(0);
  const [plan, setPlan] = useState<Plan>(
    data.plan ?? {
      start: dateKey(),
      end: "",
      mode: "prova",
      minutes: Array(7).fill(0),
    },
  );
  const month = day.slice(0, 7),
    start = ordinal(month + "-01"),
    today = dateKey();
  const dates = Array.from({ length: 31 }, (_, i) =>
    fromOrdinal(start + i),
  ).filter((d) => d.startsWith(month));
  const list = (data.activities ?? []).filter((a) => a.date === day);
  const year = day.slice(0, 4),
    ys = ordinal(year + "-01-01"),
    yd = ordinal(year + "-12-31") - ys + 1;
  return (
    <section className="v1-panel">
      <span className="section-eyebrow">PLANEJAMENTO DA JORNADA</span>
      <h1>Planejamento diário</h1>
      <label>
        Mês
        <input
          type="month"
          value={month}
          onChange={(e) => {
            if (e.target.value) setDay(e.target.value + "-01");
          }}
        />
      </label>
      <div className="month-grid">
        {weekdays.map((w) => (
          <small key={w}>{w.slice(0, 3)}</small>
        ))}
        {Array.from({ length: weekday(start) }, (_, i) => (
          <span key={i} />
        ))}
        {dates.map((d) => (
          <button key={d} aria-pressed={d === day} onClick={() => setDay(d)}>
            {+d.slice(-2)}
            {data.activities?.some((a) => a.date === d) ? " •" : ""}
          </button>
        ))}
      </div>
      <h2>{displayDate(day)}</h2>
      {!list.length && <p>Sem atividades planejadas.</p>}
      {data.fiveStepSessions
        .filter((s) => s.date === day)
        .map((s) => (
          <p key={s.id}>
            Realizado · {s.topicName} ·{" "}
            {s.interrupted
              ? "Interrompido"
              : s.passedValidation
                ? "Validado"
                : "Em aprendizagem"}
          </p>
        ))}
      {activeEssays(data)
        .filter((s) => s.date === day)
        .map((s) => (
          <p key={s.id}>{essayLabel(s)} · {s.theme} · {essayTotal(s) ?? "Aguardando correção"}</p>
        ))}
      {data.assessments
        ?.filter((s) => s.date === day)
        .map((s) => (
          <p key={s.id}>Simulado · {s.name}</p>
        ))}
      {data.reviewLog
        ?.filter((s) => s.date === day)
        .map((s) => (
          <p key={s.id}>Revisão · {s.notes}</p>
        ))}
      {list.map((a) => (
        <div className="activity-row" key={a.id}>
          <label>
            <input
              type="checkbox"
              checked={a.done}
              onChange={() =>
                update((c) => ({
                  ...c,
                  activities: c.activities?.map((x) =>
                    x.id === a.id ? { ...x, done: !x.done } : x,
                  ),
                }))
              }
            />
            {a.title}
          </label>
          <button
            onClick={() => {
              setTitle(a.title);
              setTopic(a.topicId);
              setEditing(a.id);
              setKind(a.kind ?? "estudo");
              setMinutes(a.minutes ?? 0);
            }}
          >
            Editar
          </button>
          <button
            onClick={() => {
              if (confirm("Excluir esta atividade?"))
                update((c) => ({
                  ...c,
                  activities: c.activities?.filter((x) => x.id !== a.id),
                }));
            }}
          >
            Excluir
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const id = editing || crypto.randomUUID();
          update((c) => ({
            ...c,
            activities: [
              ...(c.activities ?? []).filter((a) => a.id !== id),
              {
                id,
                date: day,
                title: title.trim(),
                kind,
                minutes,
                topicId: topic,
                done: c.activities?.find((a) => a.id === id)?.done ?? false,
              },
            ],
          }));
          setTitle("");
          setEditing("");
        }}
      >
        <label>
          Atividade
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label>
          Conteúdo vinculado
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">Atividade geral</option>
            {data.topics.map((t) => (
              <option key={t.id} value={t.id}>
                {t.subjectName} · {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tipo de atividade
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {["estudo", "revisão", "avaliação"].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          Duração planejada em minutos
          <input
            type="number"
            min="0"
            max="1440"
            value={minutes}
            onChange={(e) => setMinutes(+e.target.value)}
          />
        </label>
        <button>{editing ? "Salvar atividade" : "Adicionar atividade"}</button>
      </form>
      {["Frequência anual", "Humor anual"].map((label, i) => (
        <details key={label}>
          <summary>
            {label} · {year}
          </summary>
          <div className="heat-grid">
            {Array.from({ length: yd }, (_, k) => {
              const d = fromOrdinal(ys + k),
                m = data.moods?.[d],
                present = data.attendanceHistory[d] === "present",
                required =
                  data.plan &&
                  d >= data.plan.start &&
                  d <= data.plan.end &&
                  data.plan.minutes[weekday(ys + k)] > 0;
              const status = i
                ? m
                  ? "Humor " + m
                  : "Sem registro"
                : present
                  ? "Presença"
                  : d > today
                    ? "Futuro"
                    : required && d < today
                      ? "Falta"
                      : data.plan && !required
                        ? "Descanso"
                        : "Sem registro";
              return (
                <button
                  key={d}
                  title={d + " · " + status}
                  aria-label={d + " · " + status}
                  data-state={status}
                  style={
                    i && m
                      ? { opacity: 0.3 + 0.14 * m, background: "#ef3851" }
                      : {}
                  }
                  onClick={() => setDay(d)}
                />
              );
            })}
          </div>
          <small>
            {i
              ? "Humor de 1 (muito ruim) a 5 (excelente). Quadrado vazio indica ausência de registro."
              : "Presença, falta, descanso, futuro ou sem registro. Selecione um dia para consultar."}
          </small>
          <p>
            {displayDate(day)} ·{" "}
            {i
              ? data.moods?.[day] || "Sem registro"
              : data.attendanceHistory[day] === "present"
                ? "Presença registrada"
                : "Sem presença registrada"}
          </p>
        </details>
      ))}
      <details>
        <summary>Disponibilidade e prazo</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            update((c) => ({
              ...c,
              plan,
              planHistory: c.plan
                ? [...(c.planHistory ?? []), { until: today, plan: c.plan }]
                : c.planHistory,
            }));
          }}
        >
          <label>
            Início
            <input
              type="date"
              required
              value={plan.start}
              onChange={(e) => setPlan({ ...plan, start: e.target.value })}
            />
          </label>
          <label>
            Data-alvo
            <input
              type="date"
              required
              min={plan.start}
              value={plan.end}
              onChange={(e) => setPlan({ ...plan, end: e.target.value })}
            />
          </label>
          {weekdays.map((w, i) => (
            <label key={w}>
              {w} · minutos
              <input
                type="number"
                min="0"
                max="1440"
                required
                value={plan.minutes[i]}
                onChange={(e) =>
                  setPlan({
                    ...plan,
                    minutes: plan.minutes.map((n, j) =>
                      i === j ? +e.target.value : n,
                    ),
                  })
                }
              />
            </label>
          ))}
          <p>{fmt(capacity(plan).minutes / 60)} horas disponíveis</p>
          <button>Salvar planejamento</button>
        </form>
      </details>
    </section>
  );
}
