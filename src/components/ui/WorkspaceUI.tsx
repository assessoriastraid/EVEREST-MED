import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { AnimatedValue } from "./AnimatedValue";
export function PageHeader({
  eyebrow,
  title,
  accent,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  accent?: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <header className="section-header">
      <div className="section-headline">
        <span className="section-eyebrow">{eyebrow ?? "EVERESTY · SUA JORNADA"}</span>
        <h1>{title}{accent && <> <em>{accent}</em></>}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="section-actions">{action}</div>}
    </header>
  );
}
export function Metric({
  label,
  value,
  detail,
  visual,
}: {
  label: string;
  value: React.ReactNode;
  detail?: string;
  visual?: React.ReactNode;
}) {
  return (
    <div className="metric-card">
      <span>{label}</span>
      <strong>{typeof value === "string" || typeof value === "number" ? <AnimatedValue value={value} /> : value}</strong>
      {detail && <small>{detail}</small>}
      {visual && <div className="metric-card-visual">{visual}</div>}
    </div>
  );
}
export function EmptyState({
  title,
  children,
  action,
}: {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {children && <p>{children}</p>}
      {action}
    </div>
  );
}
export function ChartPanel({
  title,
  description,
  action,
  children,
}: {
  title: React.ReactNode;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="chart-panel">
      <div className={action ? "panel-heading dashboard-panel-header" : "panel-heading"}>
        {action ? <div><h2>{title}</h2>{description && <p>{description}</p>}</div>
          : <><h2>{title}</h2>{description && <p>{description}</p>}</>}
        {action}
      </div>
      {children}
    </section>
  );
}
export function Modal({
  title,
  onClose,
  children,
  className,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current
      ?.querySelector<HTMLElement>("input,textarea,select,button")
      ?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close.current();
      if (e.key !== "Tab") return;
      const els = Array.from(
        dialog.current?.querySelectorAll<HTMLElement>(
          'button:not(:disabled),input,textarea,select,[tabindex="0"]',
        ) ?? [],
      ).filter((el) => el.getClientRects().length > 0);
      const first = els[0],
        last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", key);
      previous?.focus();
    };
  }, []);
  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialog}
        className={className ? `app-modal ${className}` : "app-modal"}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header>
          <h2>{title}</h2>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Fechar janela"
          >
            <X size={20} />
          </button>
        </header>
        <div className="modal-content">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
