import React, { useState } from "react";
import {
  ArrowUpRight,
  ArrowRight,
  Play,
  Flame,
  BookOpen,
  Layers,
  Check,
  Target,
} from "lucide-react";
import { ActiveTab, StudyTopic, WeeklySchedule } from "../types";

type Props = {
  objective: string;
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
  objective,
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
          <h1>
            <span className="kevin-name">{objective}</span>
          </h1>
        </div>
        <div className="home-date">
          <span>{now.toLocaleDateString("pt-BR", { weekday: "long" })}</span>
          <strong>
            {now.toLocaleDateString("pt-BR", { day: "numeric", month: "long" })}
          </strong>
        </div>
      </div>
      <section className="home-hero ascent-hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <span className="ascent-kicker"><span className="caption-dot" /> Próxima sessão</span>
          <h2 id="hero-title">Um passo<br /><em>mais alto.</em></h2>
          <p>{nextTopic ? `${nextTopic.subjectName} · ${nextTopic.name}` : "Escolha um assunto para começar sua sessão de foco."}</p>
          <button className="home-primary" onClick={start}>
            <Play size={16} fill="currentColor" />
            {nextTopic ? "Continuar estudando" : "Começar a estudar"}
            <ArrowRight size={18} />
          </button>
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
      </div>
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
