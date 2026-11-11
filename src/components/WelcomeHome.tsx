import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Mountain,
  Play,
  Clock3,
  Flame,
  BookOpen,
  PenLine,
  Brain,
  Layers,
  Check,
  ChevronDown,
  LayoutDashboard,
  Target,
} from "lucide-react";
import { ActiveTab, StudyTopic, WeeklySchedule } from "../types";

type Props = {
  topics: StudyTopic[];
  streakDays: number;
  weeklySchedule: WeeklySchedule;
  onNavigate: (tab: ActiveTab) => void;
  onStartTopic: (id: string) => void;
  onOpenPlanner: () => void;
  onUpdateSchedule: (schedule: WeeklySchedule) => void;
  checkedIn: boolean;
  onCheckIn: () => void;
};
const shortcuts = [
  {
    tab: "subjects" as const,
    title: "Matérias",
    text: "Veja o que falta estudar.",
    icon: BookOpen,
    color: "mint",
  },
  {
    tab: "method" as const,
    title: "Sessão de foco",
    text: "Estude com um método claro.",
    icon: Play,
    color: "peach",
  },
  {
    tab: "errors" as const,
    title: "Banco de erros",
    text: "Entenda o que precisa revisar.",
    icon: Target,
    color: "lilac",
  },
  {
    tab: "pillars" as const,
    title: "Trilha de estudos",
    text: "Acompanhe os conteúdos de cada nível.",
    icon: Layers,
    color: "sand",
  },
];
export function WelcomeHome({
  topics,
  streakDays,
  weeklySchedule,
  onNavigate,
  onStartTopic,
  onUpdateSchedule,
  onOpenPlanner,
  checkedIn,
  onCheckIn,
}: Props) {
  const now = new Date();
  const dayId = ["dom", "seg", "ter", "qua", "qui", "sex", "sab"][now.getDay()];
  const tasks = weeklySchedule.find((day) => day.dayId === dayId)?.tasks ?? [];
  const done = tasks.filter((task) => task.completed).length;
  const progress = topics.length
    ? Math.round(
        (topics.filter((t) => t.status === "Dominado").length / topics.length) *
          100,
      )
    : 0;
  const nextTopic =
    topics.find((t) => t.status === "Estudando") ??
    topics.find((t) => t.status === "Pendente");

  const start = () =>
    nextTopic ? onStartTopic(nextTopic.id) : onNavigate("method");
  const toggleTask = (id: string) =>
    onUpdateSchedule(
      weeklySchedule.map((day) =>
        day.dayId === dayId
          ? {
              ...day,
              tasks: day.tasks.map((t) =>
                t.id === id ? { ...t, completed: !t.completed } : t,
              ),
            }
          : day,
      ),
    );
  return (
    <div className="welcome-home">
      <div className="home-heading">
        <div>
          <div className="home-eyebrow">
            <span className="caption-dot" /> PREPARAÇÃO DE ALTA PERFORMANCE
          </div>
          <h1>
            Olá, <span className="kevin-name">futuro doutor Kevin.</span>
          </h1>
          <p>Vamos continuar? Seu plano de hoje está aqui.</p>
        </div>
        <div className="home-date">
          <span>{now.toLocaleDateString("pt-BR", { weekday: "long" })}</span>
          <strong>
            {now.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}
          </strong>
        </div>
      </div>
      <section className="home-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="hero-tag">
            <Mountain size={15} /> SEU PRÓXIMO PASSO
          </div>
          <h2 id="hero-title">
            Vamos escolher
            <br />
            <em>o foco de hoje?</em>
          </h2>
          <p>
            Escolha um assunto e separe um tempo para estudar.
            <br className="desktop-break" /> Você pode seguir o método e
            acompanhar seu progresso por aqui.
          </p>
          <button className="home-primary" onClick={start}>
            <Play size={16} fill="currentColor" />
            {nextTopic ? "Continuar estudando" : "Começar a estudar"}
            <ArrowRight size={18} />
          </button>
          <div className="hero-footnote">
            <Clock3 size={14} /> Sessão guiada · 1 hora de foco
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 520 380" fill="none">
            <defs>
              <linearGradient
                id="mountain-back"
                x1="280"
                y1="40"
                x2="280"
                y2="380"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#e45d70" stopOpacity=".55" />
                <stop offset="1" stopColor="#4b1420" stopOpacity=".1" />
              </linearGradient>
              <linearGradient
                id="mountain-front"
                x1="300"
                y1="100"
                x2="240"
                y2="370"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#f77b87" stopOpacity=".7" />
                <stop offset="1" stopColor="#4b1722" />
              </linearGradient>
            </defs>
            <circle
              cx="300"
              cy="166"
              r="118"
              stroke="#f28a97"
              strokeOpacity=".12"
            />
            <circle
              cx="300"
              cy="166"
              r="158"
              stroke="#f28a97"
              strokeOpacity=".07"
            />
            <path
              d="M20 360 190 145 260 229 352 98 530 360"
              fill="url(#mountain-back)"
            />
            <path d="M90 380 280 80 470 380" fill="url(#mountain-front)" />
            <path
              d="m280 80-56 89 42-20 16 12 19-16 28 15-49-80Z"
              fill="#ffe1e5"
              fillOpacity=".85"
            />
            <path
              d="m280 80 13 120-30 38 40 65-28 77"
              stroke="#ff9eac"
              strokeOpacity=".38"
              strokeDasharray="5 7"
            />
            <path
              d="M280 80V47m0 0 32 9-32 12"
              stroke="#ff6479"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <circle cx="297" cy="288" r="5" fill="#ff6479" />
            <circle
              cx="297"
              cy="288"
              r="12"
              stroke="#ff6479"
              strokeOpacity=".3"
            />
          </svg>
          <div className="mountain-caption">
            <span className="caption-dot" /> UM PASSO DE CADA VEZ <span>↑</span>
          </div>
        </div>
      </section>
      <section className="home-stats" aria-label="Seu progresso">
        <div>
          <span className="stat-icon mint">
            <Flame size={20} />
          </span>
          <div>
            <strong>
              {streakDays} <small>{streakDays === 1 ? "dia" : "dias"}</small>
            </strong>
            <span>de constância</span>
          </div>
        </div>
        <div>
          <span className="stat-icon lilac">
            <Target size={20} />
          </span>
          <div>
            <strong>
              {progress}
              <small>%</small>
            </strong>
            <span>dos assuntos dominados</span>
          </div>
          <div className="mini-progress">
            <i style={{ width: `${progress}%` }} />
          </div>
        </div>
        <div>
          <span className="stat-icon peach">
            <Check size={20} />
          </span>
          <div>
            <strong>
              {done}
              <small> / {tasks.length}</small>
            </strong>
            <span>tarefas concluídas hoje</span>
          </div>
        </div>
      </section>
      <div className="home-columns">
        <section className="home-tools">
          <div className="section-heading">
            <div>
              <span className="home-eyebrow">SEUS ESTUDOS</span>
              <h2>O que você quer estudar agora?</h2>
            </div>
          </div>
          <div className="shortcut-grid">
            {shortcuts.map(({ tab, title, text, icon: Icon, color }) => (
              <button
                key={tab}
                className="shortcut-card"
                onClick={() => onNavigate(tab)}
              >
                <span className={`shortcut-icon ${color}`}>
                  <Icon size={22} />
                </span>
                <ArrowUpRight className="shortcut-arrow" size={18} />
                <h3>{title}</h3>
                <p>{text}</p>
              </button>
            ))}
          </div>
          <button
            className="home-evolution"
            onClick={() => onNavigate("analytics")}
          >
            <span>
              <Target size={19} /> Veja como seus estudos estão indo
            </span>
            <span>
              Ver evolução <ArrowRight size={16} />
            </span>
          </button>
        </section>
        <section className="home-agenda">
          <div className="section-heading">
            <div>
              <span className="home-eyebrow">PARA HOJE</span>
              <h2>Seu plano de hoje</h2>
            </div>
            <span className="task-count">
              {tasks.length} {tasks.length === 1 ? "tarefa" : "tarefas"}
            </span>
          </div>
          <div className="agenda-list">
            {tasks.length ? (
              tasks.map((task) => (
                <div
                  className={`agenda-task ${task.completed ? "is-complete" : ""}`}
                  key={task.id}
                >
                  <button
                    aria-label={`${task.completed ? "Desmarcar" : "Concluir"} ${task.topic}`}
                    aria-pressed={task.completed}
                    onClick={() => toggleTask(task.id)}
                    className="task-check"
                  >
                    {task.completed && <Check size={13} />}
                  </button>
                  <div>
                    <span>
                      {task.time} · {task.subject}
                    </span>
                    <strong>{task.topic}</strong>
                  </div>
                </div>
              ))
            ) : (
              <div className="agenda-empty">
                <BookOpen size={25} />
                <strong>Você ainda não tem tarefas para hoje</strong>
                <p>
                  Que tal escolher um assunto? Você também pode organizar a
                  semana por aqui.
                </p>
                <button onClick={() => onNavigate("subjects")}>
                  Escolher uma matéria <ArrowRight size={15} />
                </button>
              </div>
            )}
          </div>
          <button className="agenda-footer" onClick={onOpenPlanner}>
            Organizar a semana <ArrowUpRight size={16} />
          </button>
        </section>
      </div>
      {nextTopic && (
        <div className="next-topic">
          <span className="next-topic-label">
            <span className="caption-dot" /> PRÓXIMO CONTEÚDO
          </span>
          <p>
            <strong>{nextTopic.subjectName}</strong>
            <span> / </span>
            {nextTopic.name}
          </p>
          <button onClick={start}>
            Estudar agora <ArrowRight size={16} />
          </button>
        </div>
      )}
      <div className="home-checkin">
        <div>
          <strong>
            {checkedIn
              ? "Sua presença de hoje está registrada."
              : "Já estudou hoje?"}
          </strong>
          <p>
            {checkedIn
              ? "Bom trabalho. Continue com o que planejou para hoje."
              : "Registre sua presença para acompanhar seus dias de estudo."}
          </p>
        </div>
        <button
          className={checkedIn ? "button-secondary" : "button-primary"}
          onClick={onCheckIn}
          disabled={checkedIn}
        >
          <Check size={16} />
          {checkedIn ? "Presença confirmada" : "Confirmar presença"}
        </button>
      </div>
    </div>
  );
}
