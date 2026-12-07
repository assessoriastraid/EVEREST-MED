import { useId } from "react";
import "./frequency-ninja.css";

const stages = [
  "Serenidade", "Atenção", "Foco", "Determinação", "Tensão", "Desafio",
  "Centelha", "Intensidade", "Fúria", "Tempestade", "Ira lunar",
];

function Eye({ rank, mirrored = false, fill }: { rank: number; mirrored?: boolean; fill: string }) {
  const tension = (rank - 1) / 10;
  const outer = 128 - 5 * tension;
  const inner = 131 + 5 * tension;
  const lid = `M109 ${outer} Q124 ${122 + 4 * tension} 149 ${inner} Q132 ${145 - 5 * tension} 118 136 Q112 133 109 ${outer}Z`;
  return <g transform={mirrored ? "translate(320 0) scale(-1 1)" : undefined}>
    <g className="lunar-lids">
      <path d={lid} fill="#07080d" stroke="#080910" strokeWidth="3" />
      <path d={lid} fill={fill} />
    </g>
  </g>;
}

function Discharge({ mirrored, rank }: { mirrored?: boolean; rank: number }) {
  const path = rank >= 10 ? "M131 145L108 140 113 132 88 137 92 125 66 123 73 114 48 104"
    : rank >= 8 ? "M131 145L110 141 114 134 92 137 96 128 76 123"
    : "M131 145L115 141 118 136 101 137";
  return <g transform={mirrored ? "translate(320 0) scale(-1 1)" : undefined}>
    <g className={mirrored ? "lunar-bolt lunar-echo" : "lunar-bolt"} fill="none" strokeLinejoin="miter">
      <path d={path} stroke="#fb2345" strokeWidth="4.4" />
      <path d={path} stroke="#ffe2c7" strokeWidth="1.5" />
      {rank >= 9 && <path d="M93 136l-8 9-8-1-9 6" stroke="#ff705f" strokeWidth="1.5"/>}
      {rank === 11 && <path d="M74 124l-4-15-9 1-10-19" stroke="#ffb49e" strokeWidth="1.8"/>}
    </g>
  </g>;
}

export function FrequencyNinjaIcon({ level }: { level: number }) {
  const rank = Math.max(1, Math.min(11, Math.trunc(level) || 1));
  const id = useId();
  const paint = (key: string) => `url(#${id}-${key})`;
  return <svg className="lunar-portrait" viewBox="0 0 320 320" role="img"
    aria-label={`Ninja da frequência · nível ${rank} de 11 · ${stages[rank - 1]}`}>
    <defs>
      <radialGradient id={`${id}-moon`} cx=".67" cy=".24" r=".86">
        <stop stopColor="#b63b48"/><stop offset=".55" stopColor="#702331"/><stop offset="1" stopColor="#32121e"/>
      </radialGradient>
      <linearGradient id={`${id}-eyes`} x2=".18" y2="1">
        <stop stopColor={rank < 5 ? "#fff1df" : "#ffe2d0"}/>
        <stop offset=".6" stopColor={rank < 4 ? "#e8c2b7" : "#ff7a71"}/>
        <stop offset="1" stopColor={rank < 4 ? "#ad777e" : "#e32843"}/>
      </linearGradient>
    </defs>
    <circle cx="171" cy="136" r="92" fill={paint("moon")} />
    <image href="/images/frequency/shadow-ninja.webp" width="320" height="320" />
    <Eye rank={rank} fill={paint("eyes")} />
    <Eye rank={rank} mirrored fill={paint("eyes")} />

    {/* Woven rank marks follow the face wrap and the slope of the brow band. */}
    {rank >= 2 && <path d="M110 114q13-5 25-6l-6 3-18 5Z" fill="#99525e"/>}
    {rank >= 3 && <path d="M112 109q15-5 25-5l-7 3-18 4Z" fill="#be6973"/>}
    {rank >= 4 && <path d="M182 154l22-10-3 4-21 10Z" fill="#97404d"/>}
    {rank >= 5 && <path d="M183 161l19-10-3 5-19 9Z" fill="#c15463"/>}
    {rank >= 6 && <path d="M116 150l13 6-2 3-11-6Z" fill="#b4525d"/>}
    {rank >= 9 && <path d="M149 111l11-10 11 8-11-4Z" fill="#df8f89"/>}
    {rank === 11 && <path d="M144 109l16-16 16 13-16-8Z" fill="#f8c1a9"/>}
    <g transform="translate(0 -15)">
      {rank >= 7 && <Discharge rank={rank}/>}
      {rank >= 8 && <Discharge mirrored rank={rank}/>}
    </g>

    <g fill="none" strokeWidth="2.6" strokeLinecap="round">
      {stages.map((stage, index) => <circle key={stage} cx="160" cy="160" r="133" pathLength="360"
        transform={`rotate(${136 + index * 25} 160 160)`} strokeDasharray="16 344"
        stroke={index < rank ? "#ffac89" : "#6a535e"} />)}
    </g>
  </svg>;
}
