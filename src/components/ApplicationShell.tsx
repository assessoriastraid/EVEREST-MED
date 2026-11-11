import React, { useEffect, useRef, useState } from "react";
import {
  Mountain,
  LayoutDashboard,
  BookOpen,
  Zap,
  Layers,
  PenTool,
  Brain,
  TrendingUp,
  AlertTriangle,
  Trophy,
  Gift,
  SlidersHorizontal,
  ChevronRight,
  ArrowUpRight,
  Menu,
  X,
  MoreHorizontal,
  Check,
  LoaderCircle,
  Save,
  Crosshair,
} from "lucide-react";
import { ActiveTab } from "../types";

export const navigationGroups: {
  label: string;
  items: { id: ActiveTab; label: string; icon: typeof BookOpen }[];
}[] = [
  {
    label: "Visão geral",
    items: [
      { id: "dashboard", label: "Central de estudos", icon: LayoutDashboard },
    ],
  },
  {
    label: "Preparação",
    items: [
      { id: "subjects", label: "Matérias", icon: BookOpen },
      { id: "method", label: "Iniciar sessão", icon: Zap },
      { id: "pillars", label: "Trilha de estudos", icon: Layers },
    ],
  },
  {
    label: "Desempenho",
    items: [
      { id: "analytics", label: "Seu desempenho", icon: TrendingUp },
      { id: "mock-tests", label: "Simulados", icon: Trophy },
      { id: "errors", label: "Banco de erros", icon: AlertTriangle },
      { id: "rewards", label: "Conquistas", icon: Gift },
    ],
  },
  {
    label: "Organização",
    items: [
      {
        id: "editor",
        label: "Planejamento e ajustes",
        icon: SlidersHorizontal,
      },
    ],
  },
];

type Props = {
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
  onSave: () => void;
  isSaving: boolean;
  lastSavedAt: string;
  saveError?: string;
  children: React.ReactNode;
};
export function ApplicationShell({
  activeTab,
  onNavigate,
  onSave,
  isSaving,
  lastSavedAt,
  saveError,
  children,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const drawer = useRef<HTMLElement>(null);
  const activeItem = navigationGroups
    .flatMap((g) => g.items)
    .find((item) => item.id === activeTab)!;
  const group = navigationGroups.find((g) =>
    g.items.some((item) => item.id === activeTab),
  )!;
  const navigate = (tab: ActiveTab) => {
    onNavigate(tab);
    setMenuOpen(false);
  };
  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.activeElement as HTMLElement;
    const oldOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawer.current?.querySelector<HTMLButtonElement>("button")?.focus();
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
      if (e.key !== "Tab") return;
      const controls =
        drawer.current?.querySelectorAll<HTMLButtonElement>("button");
      if (!controls?.length) return;
      const first = controls[0],
        last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const media = window.matchMedia("(min-width: 1100px)");
    const closeOnDesktop = () => {
      if (media.matches) setMenuOpen(false);
    };
    media.addEventListener("change", closeOnDesktop);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener("keydown", handleKey);
      media.removeEventListener("change", closeOnDesktop);
      previous?.focus();
    };
  }, [menuOpen]);
  return (
    <div className="performance-app">
      <a href="#main-content" className="skip-content">
        Ir para o conteúdo
      </a>
      {menuOpen && (
        <button
          className="sidebar-overlay"
          onClick={() => setMenuOpen(false)}
          aria-label="Fechar navegação"
          tabIndex={-1}
        />
      )}
      <aside
        ref={drawer}
        className={`app-sidebar ${menuOpen ? "is-open" : ""}`}
        {...(menuOpen
          ? {
              role: "dialog",
              "aria-modal": true,
              "aria-label": "Menu de navegação",
            }
          : {})}
      >
        <div className="sidebar-brand">
          <button
            onClick={() => navigate("dashboard")}
            aria-label="Everest Med — início"
          >
            <span className="brand-symbol">
              <Mountain size={24} />
            </span>
            <span className="brand-wordmark">
              EVEREST
              <span>
                MED <i /> ALTA PERFORMANCE
              </span>
            </span>
          </button>
          <button
            className="drawer-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Fechar menu"
          >
            <X size={20} />
          </button>
        </div>
        <div className="workspace-label">
          <span className="workspace-avatar">
            <Crosshair size={17} />
          </span>
          <div>
            Futuro doutor Kevin<span>Preparação para Medicina</span>
          </div>
          <span className="workspace-dot" />
        </div>
        <nav className="sidebar-navigation" aria-label="Navegação principal">
          {navigationGroups.map((group) => (
            <div className="nav-group" key={group.label}>
              <h2>{group.label}</h2>
              {group.items.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  data-nav={id}
                  aria-current={activeTab === id ? "page" : undefined}
                  className={`sidebar-link ${activeTab === id ? "active" : ""}`}
                  onClick={() => navigate(id)}
                >
                  <Icon size={18} />
                  <span>{label}</span>
                  {activeTab === id && <ChevronRight size={14} />}
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="focus-note">
            <span>UM ASSUNTO DE CADA VEZ</span>
            <p>
              Escolha por onde começar.
              <br />A gente acompanha o progresso.
            </p>
            <button onClick={() => navigate("method")}>
              Iniciar sessão <ArrowUpRight size={15} />
            </button>
          </div>
          <div className="sidebar-signature">
            <span className="signature-square">EM</span>
            <div>
              Everest Med<span>Seu plano para Medicina.</span>
            </div>
          </div>
        </div>
      </aside>
      <div className="app-workspace">
        <header className="workspace-header">
          <div className="header-location">
            <button
              ref={menuTrigger}
              className="menu-trigger"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-label="Abrir menu de navegação"
            >
              <Menu size={21} />
            </button>
            <span className="breadcrumb-parent">{group.label}</span>
            <ChevronRight size={13} />
            <strong>{activeItem.label}</strong>
          </div>
          <div className="header-actions">
            <span className="save-status" role="status">
              {isSaving ? (
                <LoaderCircle size={14} className="saving-spinner" />
              ) : saveError ? (
                <AlertTriangle size={14} />
              ) : lastSavedAt ? (
                <Check size={14} />
              ) : (
                <Save size={14} />
              )}
              <span>
                {isSaving
                  ? "Salvando…"
                  : saveError
                    ? "Alterações não salvas"
                    : lastSavedAt
                      ? `Salvo às ${lastSavedAt}`
                      : "Dados carregados"}
              </span>
            </span>
            <button
              className={`save-button ${saveError ? "has-save-error" : ""}`}
              onClick={onSave}
              disabled={isSaving}
              aria-label="Salvar progresso"
            >
              {saveError ? <AlertTriangle size={15} /> : <Save size={15} />}
              <span>Salvar progresso</span>
            </button>
            <span className="header-avatar" aria-label="Kevin">
              K
            </span>
          </div>
        </header>
        {children}
        <footer className="workspace-footer">
          <span>
            EVEREST MED <i /> FOCO. CONSTÂNCIA. APROVAÇÃO.
          </span>
          <span>
            © {new Date().getFullYear()} · Seu espaço de alta performance
          </span>
        </footer>
      </div>
      <nav className="mobile-navigation" aria-label="Acesso rápido">
        {[
          { id: "dashboard", label: "Início", icon: LayoutDashboard },
          { id: "subjects", label: "Matérias", icon: BookOpen },
          { id: "method", label: "Foco", icon: Zap },
          { id: "analytics", label: "Evolução", icon: TrendingUp },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            aria-current={activeTab === id ? "page" : undefined}
            className={activeTab === id ? "active" : ""}
            onClick={() => navigate(id as ActiveTab)}
          >
            <Icon size={20} />
            <span>{label}</span>
          </button>
        ))}
        <button
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-label="Mais áreas do aplicativo"
        >
          <MoreHorizontal size={21} />
          <span>Mais</span>
        </button>
      </nav>
    </div>
  );
}
