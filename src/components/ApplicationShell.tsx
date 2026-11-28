import type { ReactNode } from "react";
import {
  Award,
  ChartNoAxesCombined,
  ChevronsUpDown,
  ClipboardCheck,
  House,
  LibraryBig,
  Mountain,
  Route,
  Timer,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ActiveTab } from "../types";
import { MobileNavigation } from "./MobileNavigation";

const navigation: { id: ActiveTab; label: string; icon: LucideIcon }[] = [
  { id: "dashboard", label: "Início", icon: House },
  { id: "pillars", label: "Trilha", icon: Route },
  { id: "method", label: "Foco", icon: Timer },
  { id: "subjects", label: "Matérias", icon: LibraryBig },
  { id: "analytics", label: "Evolução", icon: ChartNoAxesCombined },
  { id: "errors", label: "Banco de erros", icon: ClipboardCheck },
  { id: "rewards", label: "Conquistas", icon: Award },
];

export function ApplicationShell({
  activeTab,
  onNavigate,
  objective,
  onChooseEverest,
  children,
}: {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  objective: string;
  onChooseEverest: () => void;
  children: ReactNode;
}) {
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
          aria-label="Everesty — início"
        >
          <span className="brand-symbol">
            <Mountain size={22} aria-hidden="true" />
          </span>
          <span className="brand-wordmark">Everesty</span>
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
        <header className="workspace-header">
          <strong className="study-page-label">
            {navigation.find(({ id }) => id === activeTab)?.label}
          </strong>
          <button
            className="everest-switch"
            type="button"
            onClick={onChooseEverest}
            aria-label={`Meus Everests. Objetivo atual: ${objective}`}
          >
            <Mountain size={17} strokeWidth={1.7} aria-hidden="true" />
            <span className="everest-switch-copy">
              <small>Meus Everests</small>
              <span>{objective}</span>
            </span>
            <ChevronsUpDown size={14} aria-hidden="true" />
          </button>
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
