import { Brand } from "./Brand";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ListChecks,
  PenLine,
  ScrollText,
  History,
  Shield,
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
  { id: "method", label: "Método", icon: Timer },
  { id: "questions", label: "Questões", icon: ListChecks },
  { id: "essays", label: "Redações", icon: PenLine },
  { id: "mocks", label: "Simulados", icon: ScrollText },
  { id: "errors", label: "Banco de erros", icon: ClipboardCheck },
  { id: "achievements", label: "Conquistas", icon: Trophy },
  { id: "rewards", label: "Recompensas", icon: Gift },
  { id: "reviews", label: "Revisões", icon: History },
  { id: "analytics", label: "Dashboard Geral", icon: ChartNoAxesCombined },
  { id: "admin", label: "Administrador", icon: Shield },
];

export function ApplicationShell({
  owner,
  essays,
  activeTab,
  onNavigate,
  canGoBack,
  canGoForward,
  onBack,
  onForward,
  objective,
  onChooseEverest,
  onSignOut,
  children,
}: {
  owner: boolean;
  essays: boolean;
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  canGoBack: boolean;
  canGoForward: boolean;
  onBack: () => void;
  onForward: () => void;
  objective: string;
  onChooseEverest: () => void;
  onSignOut: () => void;
  children: ReactNode;
}) {
  const navigation = allTabs.filter(
    (t) => (t.id !== "admin" || owner) && (t.id !== "essays" || essays),
  );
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
          {navigation.map(({ id, label, icon: Icon }) => (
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
            <div
              className="workspace-history"
              role="group"
              aria-label="Histórico de telas"
            >
              <button
                type="button"
                aria-label="Voltar"
                title="Voltar"
                onClick={onBack}
                disabled={!canGoBack}
              >
                <ArrowLeft size={18} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Avançar"
                title="Avançar"
                onClick={onForward}
                disabled={!canGoForward}
              >
                <ArrowRight size={18} aria-hidden="true" />
              </button>
            </div>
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
        items={navigation}
        activeTab={activeTab}
        onNavigate={onNavigate}
      />
    </div>
  );
}
