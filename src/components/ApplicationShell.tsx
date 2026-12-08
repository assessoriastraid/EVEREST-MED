import { Brand } from "./Brand";
import { useEffect, useState, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUp,
  CalendarDays,
  ListChecks,
  PenLine,
  ScrollText,
  History,
  UserRound,
  LogOut,
  ChartNoAxesCombined,
  ChevronsUpDown,
  ClipboardCheck,
  House,
  Layers3,
  Route,
  Timer,
  Trophy,
  Gift,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ActiveTab } from "../types";
import { MobileNavigation } from "./MobileNavigation";

const allTabs: { id: ActiveTab; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Início", icon: House },
  { id: "calendar", label: "Calendário", icon: CalendarDays },
  { id: "pillars", label: "Pilares", icon: Route },
  { id: "method", label: "Ascensão Cognitiva", icon: Timer },
  { id: "questions", label: "Questões", icon: ListChecks },
  { id: "essays", label: "Redações", icon: PenLine },
  { id: "mocks", label: "Simulados", icon: ScrollText },
  { id: "errors", label: "Erros", icon: ClipboardCheck },
  { id: "reviews", label: "Revisões", icon: History },
  { id: "analytics", label: "Dashboards", icon: ChartNoAxesCombined },
  { id: "achievements", label: "Conquistas", icon: Trophy },
  { id: "rewards", label: "Recompensas", icon: Gift },
  { id: "user", label: "Usuário", icon: UserRound },
];

export function ApplicationShell({
  essaysEnabled,
  activeTab,
  onNavigate,
  canGoBack,
  onBack,
  objective,
  onChooseEverest,
  onSignOut,
  children,
}: {
  essaysEnabled: boolean;
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  canGoBack: boolean;
  onBack: () => void;
  objective: string;
  onChooseEverest: () => void;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const updateVisibility = () => setShowBackToTop(window.scrollY > 400);
    updateVisibility();
    window.addEventListener("scroll", updateVisibility, { passive: true });
    return () => window.removeEventListener("scroll", updateVisibility);
  }, [activeTab]);

  const tabs = essaysEnabled ? allTabs : allTabs.filter((tab) => tab.id !== "essays");
  return (
    <div className="performance-app study-shell">
      <a href="#main-content" className="skip-content">
        Ir para o conteúdo
      </a>
      <aside className="app-sidebar">
        <button
          type="button"
          className="study-brand"
          onClick={() => onNavigate("dashboard")}
          aria-label="EVERWESTY — início"
        >
          <Brand />
        </button>
        <nav className="sidebar-navigation" aria-label="Navegação principal">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-nav={id}
              aria-current={activeTab === id ? "page" : undefined}
              className={`sidebar-link ${activeTab === id ? "active" : ""}`}
              onClick={() => onNavigate(id)}
            >
              <Icon size={19} strokeWidth={1.7} aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <div className="app-workspace">
        <div className="workspace-art-backdrop" aria-hidden="true" />
        <header className="workspace-header">
          <button
            type="button"
            className="workspace-brand"
            onClick={() => onNavigate("dashboard")}
            aria-label="EVERWESTY — início"
          >
            <Brand />
          </button>
          <div className="workspace-actions">
            <button
              type="button"
              className="workspace-back"
              aria-label="Voltar"
              title="Voltar"
              onClick={onBack}
              disabled={!canGoBack}
            >
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
            <button
              className="everest-switch"
              type="button"
              onClick={onChooseEverest}
              aria-label={`Minhas jornadas. Objetivo atual: ${objective}`}
            >
              <Layers3 size={17} strokeWidth={1.7} aria-hidden="true" />
              <span className="everest-switch-copy">
                <small>Minhas jornadas</small>
                <span>{objective}</span>
              </span>
              <ChevronsUpDown size={14} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="workspace-signout"
              onClick={onSignOut}
              aria-label="Sair da conta"
            >
              <LogOut size={16} aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </header>
        {children}
      </div>
      <MobileNavigation
        items={tabs}
        activeTab={activeTab}
        onNavigate={onNavigate}
      />
      {showBackToTop && (
        <button
          type="button"
          className="back-to-top"
          aria-label="Voltar ao topo da página"
          title="Voltar ao topo"
          onClick={() =>
            window.scrollTo({
              top: 0,
              behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
            })
          }
        >
          <ArrowUp size={20} strokeWidth={2} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
