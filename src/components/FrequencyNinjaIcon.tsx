import type { CSSProperties } from "react";

export function FrequencyNinjaIcon({ level }: { level: number }) {
  const src = `/images/frequency-ninjas/ninja-${String(level).padStart(2, "0")}.png`;
  const style = { "--ninja-level": level } as CSSProperties;

  return (
    <div
      className={`frequency-ninja-art${level === 11 ? " is-flying" : ""}`}
      style={style}
      role="img"
      aria-label={`Ninja da frequência no nível ${level}`}
    >
      <span className="frequency-ninja-moon" aria-hidden="true" />
      <span className="frequency-ninja-frame">
        <img className="frequency-ninja-base" src={src} alt="" draggable="false" />
        {level >= 4 && (
          <img className="frequency-ninja-scarf" src={src} alt="" draggable="false" aria-hidden="true" />
        )}
        <img className="frequency-ninja-eyes" src={src} alt="" draggable="false" aria-hidden="true" />
      </span>
      {level >= 9 && <span className="frequency-ninja-ray frequency-ninja-ray-left" aria-hidden="true" />}
      {level >= 9 && <span className="frequency-ninja-ray frequency-ninja-ray-right" aria-hidden="true" />}
    </div>
  );
}
