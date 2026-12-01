import { useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Check } from "lucide-react";

export function PacReasonRail({ options, value, onSelect }: {
  options: readonly string[];
  value?: string;
  onSelect: (reason: string) => void;
}) {
  const dots = useRef<Array<HTMLSpanElement | null>>([]);
  const pointer = useRef<number | null>(null);
  const [preview, setPreview] = useState<number>();
  const selected = value ? options.indexOf(value) : -1;
  const current = preview ?? selected;

  function nearestPoint({ clientX, clientY }: PointerEvent) {
    const centers = dots.current.map((dot) => {
      const rect = dot?.getBoundingClientRect();
      return rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
    });
    let closest = 0;
    let minDistance = Infinity;
    centers.forEach((center, index) => {
      if (!center) return;
      const distance = Math.hypot(clientX - center.x, clientY - center.y);
      if (distance < minDistance) {
        minDistance = distance;
        closest = index;
      }
    });
    return closest;
  }

  function begin(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element) ||
        !event.target.closest(".pac-reason-axis, .pac-reason-dot")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointer.current = event.pointerId;
    setPreview(nearestPoint(event));
  }

  function end(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    pointer.current = null;
    setPreview(undefined);
    if (event.type === "pointerup") onSelect(options[nearestPoint(event)]);
  }

  return (
    <div className="pac-reason-rail" role="group" aria-labelledby="pac-reason-label" aria-describedby="pac-reason-help"
      data-dragging={preview != null}
      style={{ "--pac-reason-progress": `${Math.max(0, current) * 100 / (options.length - 1)}%` } as CSSProperties}
      onPointerDown={begin}
      onPointerMove={(event) => { if (pointer.current === event.pointerId) setPreview(nearestPoint(event)); }}
      onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}>
      <span className="pac-reason-axis" aria-hidden="true" />
      {options.map((option, index) => (
        <button key={option} type="button" className="pac-reason-option" aria-pressed={selected === index}
          data-point={current === index ? "active" : index < current ? "past" : undefined} onClick={() => onSelect(option)}>
          <span className="pac-reason-dot" aria-hidden="true" ref={(element) => { dots.current[index] = element; }}>
            {current === index && <Check size={13} strokeWidth={2.6} />}
          </span>
          <span>{option}</span>
        </button>
      ))}
    </div>
  );
}
