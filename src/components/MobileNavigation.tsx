import React, { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import type { ActiveTab } from "../types";

type Item = { id: ActiveTab; label: string; icon: LucideIcon };
function revealActive(element: HTMLDivElement, smooth: boolean) {
  if (!element.clientWidth) return;
  const current = element.querySelector<HTMLElement>('[aria-current="page"]');
  if (!current) return;
  const left = current.offsetLeft;
  const right = left + current.offsetWidth;
  if (
    left < element.scrollLeft + 24 ||
    right > element.scrollLeft + element.clientWidth - 24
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
  const drag = useRef<{ x: number; left: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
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
      <span className="mobile-navigation-rail" aria-hidden="true" />
      <span id="mobile-navigation-hint" className="sr-only">
        Deslize para os lados para ver todas as abas.
      </span>
      <div
        className="mobile-navigation-scroll"
        ref={scroller}
        onPointerDown={(event) => {
          suppressClick.current = false;
          if (event.pointerType !== "mouse" || event.button !== 0) return;
          drag.current = {
            x: event.clientX,
            left: event.currentTarget.scrollLeft,
            moved: false,
          };
        }}
        onPointerMove={(event) => {
          if (!drag.current || !(event.buttons & 1)) return;
          const distance = event.clientX - drag.current.x;
          if (!drag.current.moved && Math.abs(distance) < 6) return;
          drag.current.moved = true;
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.scrollLeft = drag.current.left - distance;
        }}
        onPointerUp={() => {
          suppressClick.current = Boolean(drag.current?.moved);
          drag.current = null;
        }}
        onPointerCancel={() => {
          drag.current = null;
        }}
        onClickCapture={(event) => {
          if (event.detail && suppressClick.current) {
            event.stopPropagation();
            suppressClick.current = false;
          }
        }}
      >
        {items.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            data-mobile-nav={id}
            aria-label={label}
            aria-current={activeTab === id ? "page" : undefined}
            className={activeTab === id ? "active" : ""}
            onClick={() => onNavigate(id)}
          >
            {activeTab === id && <svg className="mobile-navigation-shape" viewBox="0 0 120 76" preserveAspectRatio="none" aria-hidden="true">
              <path d="M1 75 C17 75 19 66 22 44 C25 16 36 3 60 3 C84 3 95 16 98 44 C101 66 103 75 119 75 L1 75 Z" />
            </svg>}
            <Icon size={17} strokeWidth={1.7} aria-hidden="true" />
            <span>{id === "errors" ? "Erros" : label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
