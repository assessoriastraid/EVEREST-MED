import React, { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { ActiveTab } from "../types";

type Item = { id: ActiveTab; label: string; icon: LucideIcon };
const order: ActiveTab[] = [
  "dashboard",
  "subjects",
  "method",
  "analytics",
  "pillars",
  "errors",
  "rewards",
  "editor",
];
const labels: Record<ActiveTab, string> = {
  dashboard: "Início",
  subjects: "Matérias",
  method: "Foco",
  analytics: "Evolução",
  pillars: "Trilha",
  errors: "Erros",
  rewards: "Conquistas",
  editor: "Plano",
};
function revealActive(element: HTMLDivElement, smooth: boolean) {
  if (!element.clientWidth) return;
  const current = element.querySelector<HTMLElement>('[aria-current="page"]');
  if (!current) return;
  const left = current.offsetLeft;
  const right = left + current.offsetWidth;
  if (
    left < element.scrollLeft + 8 ||
    right > element.scrollLeft + element.clientWidth - 8
  ) {
    element.scrollTo({
      left: left - (element.clientWidth - current.offsetWidth) / 2,
      behavior:
        smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "smooth"
          : "instant",
    });
  }
}
export function MobileNavigation({
  items,
  activeTab,
  onNavigate,
}: {
  items: Item[];
  activeTab: ActiveTab;
  onNavigate: (tab: ActiveTab) => void;
}) {
  const scroller = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const element = scroller.current;
    if (!element) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() =>
        setEdges({
          left: element.scrollLeft > 4,
          right:
            element.scrollLeft + element.clientWidth < element.scrollWidth - 4,
        }),
      );
    };
    element.addEventListener("scroll", measure, { passive: true });
    const resize = new ResizeObserver(() => {
      measure();
      revealActive(element, false);
    });
    resize.observe(element);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("scroll", measure);
      resize.disconnect();
    };
  }, []);
  useEffect(() => {
    if (scroller.current) revealActive(scroller.current, true);
  }, [activeTab]);
  return (
    <nav
      className={`mobile-navigation ${edges.left ? "can-scroll-left" : ""} ${edges.right ? "can-scroll-right" : ""}`}
      aria-label="Navegação por abas"
      aria-describedby="mobile-navigation-hint"
    >
      <span id="mobile-navigation-hint" className="sr-only">
        Deslize para os lados para ver todas as abas.
      </span>
      <div className="mobile-navigation-scroll" ref={scroller}>
        {[...items]
          .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
          .map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-mobile-nav={id}
              aria-label={label}
              aria-current={activeTab === id ? "page" : undefined}
              className={activeTab === id ? "active" : ""}
              onClick={() => onNavigate(id)}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{labels[id]}</span>
            </button>
          ))}
      </div>
    </nav>
  );
}
