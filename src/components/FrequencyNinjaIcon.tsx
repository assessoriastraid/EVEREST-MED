import { useId } from "react";
import "./frequency-ninja.css";

const stages = [
  "Serenidade", "Atenção", "Foco", "Determinação", "Tensão", "Desafio",
  "Centelha", "Intensidade", "Fúria", "Tempestade", "Ira lunar",
];

function Eyes({ rank }: { rank: number }) {
  const anger = (rank - 1) / 10;
  const tip = 98 - anger * 5;
  const corner = 101 + anger * 6;
  const eye = `M128 ${tip} Q141 ${96 + anger * 2} 155 ${corner} Q142 114 132 107 Q129 104 128 ${tip}Z`;
  return <g className="ink-ninja-eyes">
    <path d={eye} />
    <path d={eye} transform="translate(320 0) scale(-1 1)" />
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
  const paint = (name: string) => `url(#${id}-${name})`;
  const sides = ["", "translate(320 0) scale(-1 1)"];
  return <svg className="ink-ninja" viewBox="0 0 320 320" role="img"
    aria-label={`Ninja da frequência · nível ${rank} de 11 · ${stages[rank - 1]}`}>
    <defs>
      <linearGradient id={id+"-moon"} x2="0" y2="1">
        <stop stopColor="#ffac92"/><stop offset=".4" stopColor="#d54b60"/><stop offset="1" stopColor="#462037"/>
      </linearGradient>
      <linearGradient id={id+"-cloth"} x2=".64" y2="1">
        <stop stopColor="#685468"/><stop offset=".38" stopColor="#3b3143"/><stop offset=".72" stopColor="#231e2e"/><stop offset="1" stopColor="#14121e"/>
      </linearGradient>
      <linearGradient id={id+"-silk"} x2="0" y2="1">
        <stop stopColor="#d57580"/><stop offset=".52" stopColor="#9c3d55"/><stop offset="1" stopColor="#67293f"/>
      </linearGradient>
    </defs>
    <circle cx="160" cy="151" r="106" fill={paint("moon")} />
    <ellipse cx="160" cy="265" rx="65" ry="5" fill="#0b0a10" opacity=".64"/>
    {sides.map(side => <g key={side} transform={side}>
      {rank >= 5 && <g transform="rotate(-34 125 153)">
        <path d="M121 73q4-4 8 0v40h-8Z" fill="#24202c" stroke="#b38891"/>
        <path d="m122 78 6 3m-6 4 6 3m-6 4 6 3" stroke="#c9727c" strokeWidth="2.5"/>
        <path d="M114 108h22v5h-22z M119 114h12l-2 106-8 10Z" fill={paint("cloth")} stroke="#856679"/>
      </g>}
      <path d="M155 191l6 19-13 21-10 21-18 1-6-12 5-16-7-12 12-21Z" fill={paint("cloth")} stroke="#856979" strokeWidth="1.15"/>
      <path d="m122 216 22 5-6 5-18-1Z" fill="#191724"/>
      <path d="m118 230 23-3-4 9-21 4Z m-2 10 21-4-3 8-20 4Z" fill="#665465"/>
      <path d="M116 245l19-3 2 15-13 5-25 1q-5-3 0-7l12-4Z" fill="#211d2c" stroke="#917783" strokeWidth="1.1"/>
      <path d="m98 260 15-2 6-4-2 5 17-3" fill="none" stroke="#ad8792" strokeWidth="1.2"/>
    </g>)}
    <g className="seal-breath">
      {sides.map(side => <g key={side} transform={side}>
        <path className="seal-silk" fill={rank >= 6 ? paint("silk") : "#473344"} d="M128 94C110 94 108 108 94 106S74 100 62 108Q74 105 86 115C104 125 116 103 128 101Z"/>
        <path className="ink-ninja-ties" fill="#342332" d="M126 98C109 108 115 121 101 131Q120 130 124 114L132 101Z"/>
      </g>)}
      <path d="M139 133q21 10 42 0l20 14-8 32-3 13 10 23-18 6-22-15-22 15-18-6 10-23-3-13-8-32Z" fill={paint("cloth")} stroke="#785c70" strokeWidth="1.25"/>
      {sides.map(side => <g key={side} transform={side}>
        <path d="m138 137 22 24-8 10-22-26Z" fill="#bdabb3"/>
        <path d="m130 194 23 3-16 17-10-2Z" fill="#292331"/>
      </g>)}
      <path d="M130 184q30 7 60 0v11q-30 7-60 0Z" fill={paint("silk")}/>
      <path d="m151 191 9-4 9 4-9 5Z" fill="#e49ba0"/>
      {rank >= 9 && <path d="m155 196 5 2 5-2 4 21-9-6-9 6Z" fill="#a04056"/>}
      {sides.map(side => <g key={side} transform={side}>
        <path d="M135 142q-14-3-21 7l-11 22 3 12 16 6 34-17-6-13-22 7 6-10Z" fill={paint("cloth")} stroke="#a18391" strokeWidth="1.25"/>
        <path d="M115 150q7-7 17-6l-4 6-16 8Z" fill="#665568"/>
        <path d="m112 178 17-10 7 11-13 7Z" fill="#211d2c"/>
        {rank >= 3 && <path d="m132 165 4-1 6 12-4 2Z" fill="#c29da9"/>}
        <path d="m147 162 5-5 1-13q0-4 3-3l2 13 2 2v13l-8 4Z" fill="#665160" stroke="#bc99a0" strokeWidth="1.2"/>
      </g>)}
      <path d="M115 94q0-20 17-29 13-8 28-11 15 3 28 11 17 9 17 29l-5 24q-7 14-25 20l-15 5-15-5q-18-6-25-20Z" fill={paint("cloth")} stroke="#ae8591" strokeWidth="1.5"/>
      <path d="M121 88q13-22 39-29l-11 9-16 8Z" fill="#766072"/>
      <path d="M116 93q44-13 88 0l-1 8q-43-13-86 0Z" fill="#201c2a"/>
      {rank >= 2 && <path d="M119 92q41-13 82 0-41-8-82 4Z" fill={paint("silk")}/>}
      <path d="M120 99q20-6 40-2 20-4 40 2l-5 15-23 5-12-5-12 5-23-5Z" fill="#100f18"/>
      <Eyes rank={rank}/>
      <path d="M122 112q21 7 38-1 17 8 38 1-6 18-26 26l-12 4-12-4q-20-8-26-26Z" fill={paint("cloth")}/>
      <path d="m133 120 27 6 27-6-27 11Z" fill="#201b29"/>
      {rank >= 4 && <path d="m139 130 21 7 21-7-9 8-12 4-12-4Z" fill="#8c354b"/>}
      {rank >= 10 && <path d="m151 82 9-10 9 10-9-5Z" fill="#d7a8ab"/>}
      {rank === 11 && <path d="m147 80 13-15 13 15-13-10Z" fill="#f6d2c0"/>}
      <g transform="translate(32 -14) scale(.8)">
        {rank >= 7 && <Discharge rank={rank}/>}
        {rank >= 8 && <Discharge mirrored rank={rank}/>}
      </g>
    </g>
    <g fill="none" strokeWidth="2.6" strokeLinecap="round">
      {stages.map((stage, index) => <circle key={stage} cx="160" cy="160" r="133" pathLength="360"
        transform={`rotate(${136 + index * 25} 160 160)`} strokeDasharray="16 344"
        stroke={index < rank ? "#ffac89" : "#6a535e"} />)}
    </g>
  </svg>;
}
