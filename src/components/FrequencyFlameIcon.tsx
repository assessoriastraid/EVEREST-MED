import type { CSSProperties } from "react";

export function FrequencyFlameIcon({ level }: { level: number }) {
  const power = Math.min(11, Math.max(1, level));
  const scale = 0.48 + power * 0.045;
  const style = { "--flame-level": power } as CSSProperties;

  return (
    <svg
      className="frequency-flame-icon"
      style={style}
      viewBox="0 0 320 320"
      role="img"
      aria-label={`Chama da frequência no nível ${power}`}
    >
      <defs>
        <radialGradient id={`flame-moon-${power}`} cx="50%" cy="45%" r="58%">
          <stop offset="0" stopColor="#ff5264" />
          <stop offset=".55" stopColor="#e3122d" />
          <stop offset="1" stopColor="#650610" />
        </radialGradient>
        <linearGradient id={`flame-outer-${power}`} x1="0" y1="1" x2=".5" y2="0">
          <stop offset="0" stopColor="#9a0718" />
          <stop offset=".5" stopColor="#ed1c2e" />
          <stop offset="1" stopColor="#ff5a68" />
        </linearGradient>
        <linearGradient id={`flame-core-${power}`} x1="0" y1="1" x2=".5" y2="0">
          <stop stopColor="#ff2b42" />
          <stop offset=".68" stopColor="#ff8b65" />
          <stop offset="1" stopColor="#fff2d7" />
        </linearGradient>
      </defs>

      <circle className="frequency-flame-moon" cx="160" cy="150" r="108" fill={`url(#flame-moon-${power})`} opacity={0.24 + power * 0.045} />
      {power >= 7 && <circle className="frequency-flame-ring" cx="160" cy="151" r="116" fill="none" stroke="#ff3047" strokeWidth="2" />}

      <g className="frequency-flame-body" transform={`translate(160 174) scale(${scale}) translate(-160 -174)`}>
        <path
          className="frequency-flame-outer"
          d="M160 286C105 286 75 255 82 210 88 172 117 154 126 116 136 139 135 157 151 166 148 122 169 91 193 52 194 100 225 120 231 164 235 194 218 214 215 230 234 217 244 194 244 177 263 205 268 235 252 259 234 286 199 294 160 286Z"
          fill={`url(#flame-outer-${power})`}
        />
        <path
          className="frequency-flame-middle"
          d="M159 277C126 277 107 256 111 229 115 205 134 193 137 165 149 181 153 191 162 197 164 172 175 151 190 132 189 164 210 181 211 210 212 245 193 277 159 277Z"
          fill="#ff3548"
        />
        <path
          className="frequency-flame-core"
          d="M160 271C140 271 130 257 133 241 136 225 151 216 158 198 163 214 178 224 184 242 188 258 178 271 160 271Z"
          fill={`url(#flame-core-${power})`}
        />

        {power >= 4 && <path className="frequency-flame-tongue flame-tongue-left" d="M100 246C72 232 70 201 89 178 87 201 105 207 113 224Z" fill="#d80f27" />}
        {power >= 5 && <path className="frequency-flame-tongue flame-tongue-right" d="M220 248C251 230 253 199 234 174 237 202 216 208 207 230Z" fill="#ef1c35" />}
        {power >= 6 && <path className="frequency-flame-tongue flame-tongue-top" d="M155 167C139 135 147 104 169 78 164 111 181 127 176 157Z" fill="#ff4054" />}
      </g>

      {power >= 8 && (
        <g className="frequency-flame-sparks" fill="#ff5365">
          <circle cx="92" cy="147" r="4" />
          <circle cx="230" cy="126" r="5" />
          <circle cx="116" cy="89" r="3" />
          {power >= 10 && <circle cx="206" cy="72" r="4" />}
          {power >= 11 && <circle cx="74" cy="202" r="3" />}
        </g>
      )}

      {power >= 9 && (
        <g className="frequency-flame-bolts" fill="none" stroke="#ff6b7b" strokeWidth="3" strokeLinecap="round">
          <path d="M79 179 57 161 70 145 49 130" />
          <path d="M241 177 264 158 251 142 273 126" />
        </g>
      )}

      <ellipse cx="160" cy="288" rx={48 + power * 4} ry="9" fill="#000" opacity=".55" />
    </svg>
  );
}
