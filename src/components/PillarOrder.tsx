import { useRef, useState } from "react";
export function PillarOrder({
  names,
  move,
}: {
  names: string[];
  move: (from: number, to: number) => void;
}) {
  const drag = useRef<number | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [active, setActive] = useState<number | null>(null);
  const end = () => {
    clearTimeout(timer.current);
    drag.current = null;
    setActive(null);
  };
  return (
    <ol className="pillar-order">
      {names.map((name, i) => (
        <li key={i} data-position={i}>
          <button
            type="button"
            className="grip"
            aria-label={"Mover " + name}
            data-active={active === i}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const activate = () => {
                drag.current = i;
                setActive(i);
              };
              if (e.pointerType === "mouse") activate();
              else timer.current = setTimeout(activate, 250);
            }}
            onPointerUp={(e) => {
              const dest = document
                .elementFromPoint(e.clientX, e.clientY)
                ?.closest("li[data-position]");
              if (
                drag.current !== null &&
                dest &&
                e.currentTarget.closest("ol") === dest.closest("ol")
              )
                move(drag.current, Number(dest.getAttribute("data-position")));
              end();
            }}
            onPointerCancel={end}
          >
            ⠿
          </button>
          <span>{name}</span>
          <button
            type="button"
            disabled={!i}
            aria-label={"Subir " + name}
            onClick={() => move(i, i - 1)}
          >
            ↑
          </button>
          <button
            type="button"
            disabled={i === names.length - 1}
            aria-label={"Descer " + name}
            onClick={() => move(i, i + 1)}
          >
            ↓
          </button>
        </li>
      ))}
    </ol>
  );
}
