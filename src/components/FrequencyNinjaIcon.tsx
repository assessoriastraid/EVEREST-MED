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
  return <svg className="ink-ninja" viewBox="0 0 320 320" role="img"
    aria-label={`Ninja da frequência · nível ${rank} de 11 · ${stages[rank - 1]}`}>
    <circle cx="162" cy="151" r="102" fill="#ae3045" />
    <g fill="#111016" stroke="#9c797f" strokeWidth="1.35" strokeLinejoin="round">
      {rank >= 5 && <g transform="rotate(35 170 160)">
        <rect x="184" y="59" width="9" height="60" rx="3" />
        <path d="M178 101h22v5h-22z M182 107h13l-1 117-11 12z" />
        <path d="m185 67 7 4m-7 3 7 4m-7 3 7 4" fill="none" stroke="#b56369" strokeWidth="2" />
      </g>}
      {rank >= 6 && <path fill="#781e31" d="M147 136Q116 150 99 140Q80 131 64 146Q79 143 87 151L72 160Q94 159 104 156Q124 163 152 146Z" />}
      {/* A single cut-paper silhouette keeps the feet, hands and shoulders legible at icon size. */}
      <path d="M145 128L174 128L182 140Q197 146 203 160L213 191Q216 201 208 205L202 206L199 199L202 195L189 174L183 193L194 251Q196 260 186 260L176 259L162 212L155 211L144 258L128 261Q120 261 122 253L132 197L132 175L119 195L120 201L114 206Q103 204 105 194L116 162Q121 148 139 139Z"/>
      <path d="M140 139Q126 129 121 120Q113 105 114 86L118 75Q136 62 161 64Q184 63 201 74Q209 90 205 107Q203 122 185 135L166 142Z"/>
      <g className="ink-ninja-ties">
        <path d="M119 87Q102 78 91 86Q82 92 75 90Q83 103 98 95Q107 89 119 93Z"/>
        <path d="M115 92Q102 95 99 108Q96 119 88 124Q103 125 108 115L120 94Z"/>
      </g>
    </g>
    <path d="M144 138Q155 148 173 166L186 183L182 194Q165 170 138 145Z" fill="#e5dadd"/>
    <path d="M131 190Q153 195 184 185L183 192Q156 201 131 197Z" fill="#42313c"/>
    {rank >= 2 && <path d="M117 87Q145 71 182 75Q142 77 118 93Z" fill="#843448"/>}
    {rank >= 3 && <path d="M130 183l-3 7-11-5 3-6Z M197 184l10-5 2 6-9 5Z" fill="#b59699"/>}
    {rank >= 4 && <path d="M132 128Q150 140 183 132L176 141Q150 150 136 139Z" fill="#ac3448"/>}
    {rank >= 8 && <path d="M171 118l20-10-5 7-13 7Z" fill="#ca4c62"/>}
    {rank >= 9 && <path d="M136 196l11 1-5 15-6-5-6 3Z" fill="#ab354b"/>}
    {rank >= 10 && <path d="M149 87l11-10 11 9-11-5Z" fill="#f5999a"/>}
    {rank === 11 && <path d="M144 84l16-15 16 14-16-9Z" fill="#f5d3c9"/>}
    <Eyes rank={rank} />
    <g transform="translate(32 -14) scale(.8)">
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
