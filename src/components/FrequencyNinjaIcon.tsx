import type { CSSProperties } from "react";

export function FrequencyNinjaIcon({ level }: { level: number }) {
  const seated = level <= 3;
  const kneeling = level === 4;
  const standing = level >= 5;
  const style = { "--ninja-level": level } as CSSProperties;

  return (
    <svg
      className="frequency-ninja-icon"
      style={style}
      viewBox="0 0 320 320"
      role="img"
      aria-label={`Ninja da frequência no nível ${level}`}
    >
      <defs>
        <radialGradient id={`moon-${level}`} cx="50%" cy="45%" r="55%">
          <stop offset="0" stopColor="#ff344a" />
          <stop offset=".62" stopColor="#dd102b" />
          <stop offset="1" stopColor="#790817" />
        </radialGradient>
        <linearGradient id={`robe-${level}`} x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="#17171a" />
          <stop offset=".55" stopColor="#050506" />
          <stop offset="1" stopColor="#23060b" />
        </linearGradient>
      </defs>

      <g className="ninja-moon">
        <circle cx="160" cy="132" r={76 + level * 1.7} fill={`url(#moon-${level})`} opacity={0.48 + level * 0.045} />
        {level >= 3 && <circle className="ninja-aura-ring" cx="160" cy="132" r="94" fill="none" stroke="#ff263f" strokeWidth="2" opacity=".42" />}
      </g>

      {level >= 9 && (
        <g className="ninja-lightning" fill="none" stroke="#ff5266" strokeLinecap="round">
          <path d="M72 112 105 126 92 145 128 154" />
          <path d="M248 106 217 125 230 142 196 153" />
          {level >= 11 && <path d="M61 168 96 157 87 181 119 177M259 165 228 157 235 181 202 176" />}
        </g>
      )}

      {seated && (
        <g className="ninja-body ninja-seated">
          <path d="M112 151Q160 122 208 151L226 227Q192 248 160 246Q128 248 94 227Z" fill={`url(#robe-${level})`} stroke="#be1b30" strokeWidth="2" />
          <path d="M128 145Q160 119 192 145L183 183H137Z" fill="#080809" stroke="#e3263e" strokeWidth="2" />
          <circle cx="160" cy="130" r="25" fill="#050506" />
          {level <= 2 ? (
            <g className="ninja-hat">
              <path d="M94 127 160 92 226 127Z" fill="#111113" stroke="#e3263e" strokeWidth="2" />
              <path d="M107 127Q160 141 213 127" fill="none" stroke="#6f111f" strokeWidth="3" />
            </g>
          ) : (
            <path className="ninja-hood" d="M128 132Q130 92 160 85Q190 92 192 132L180 148H140Z" fill="#09090a" stroke="#e3263e" strokeWidth="2" />
          )}
          <path d="M97 211Q60 235 53 258Q105 269 151 240M223 211Q260 235 267 258Q215 269 169 240" fill="#080809" stroke="#c51b31" strokeWidth="3" strokeLinecap="round" />
          <path d="M104 207Q127 214 143 228M216 207Q193 214 177 228" fill="none" stroke="#ed2942" strokeWidth="3" strokeLinecap="round" />
          <circle cx="96" cy="207" r="7" fill="#080809" stroke="#e52a42" strokeWidth="2" />
          <circle cx="224" cy="207" r="7" fill="#080809" stroke="#e52a42" strokeWidth="2" />
          {level >= 2 && <path className="ninja-core" d="M160 158C148 169 151 182 160 188 169 182 172 169 160 158Z" fill="#ff263f" />}
        </g>
      )}

      {kneeling && (
        <g className="ninja-body ninja-kneeling">
          <path d="M132 125Q160 99 188 125L198 181 226 244H170L154 197 132 249H82L124 178Z" fill={`url(#robe-${level})`} stroke="#db2038" strokeWidth="3" />
          <path className="ninja-hood" d="M132 126Q134 88 160 82Q186 89 188 126L176 143H144Z" fill="#070708" stroke="#e3263e" strokeWidth="2" />
          <path className="ninja-scarf" d="M183 119Q225 118 244 139Q211 130 188 143M182 127Q221 142 232 164Q207 149 180 145" fill="#111113" stroke="#c81931" strokeWidth="2" />
          <path className="ninja-eye" d="M151 119 160 115 168 119 160 124Z" fill="#ff3048" />
        </g>
      )}

      {standing && (
        <g className="ninja-body ninja-standing">
          <path d="M125 125Q160 99 195 125L208 211 196 270H166L160 211 154 270H124L112 211Z" fill={`url(#robe-${level})`} stroke="#e1243c" strokeWidth="3" />
          <path className="ninja-hood" d="M129 128Q130 87 160 79Q190 87 191 128L178 147H142Z" fill="#060607" stroke="#ef2941" strokeWidth="2.5" />
          <path className="ninja-scarf" d="M186 112Q230 108 251 132Q217 123 189 140M185 122Q230 138 244 162Q214 148 184 143" fill="#121214" stroke="#d81f37" strokeWidth="2.5" />
          <path d="M119 146 160 177 200 146M116 177H204M121 207H199" fill="none" stroke="#c51d32" strokeWidth="4" />
          <path d="M115 146 91 205 105 215 132 165M205 146 229 205 215 215 188 165" fill="#080809" stroke="#dd243b" strokeWidth="3" />
          <path d="M145 118 157 114 153 123ZM175 118 163 114 167 123Z" className="ninja-eye" fill="#ff334b" />
          {level >= 8 && (
            <g className="ninja-armor" fill="#151518" stroke="#ef2941" strokeWidth="2">
              <path d="M118 137 89 151 105 174 128 157Z" />
              <path d="M202 137 231 151 215 174 192 157Z" />
              <path d="M126 156 160 174 194 156 190 205 160 220 130 205Z" />
            </g>
          )}
        </g>
      )}

      {level >= 6 && (
        <g className="ninja-sword" strokeLinecap="round">
          {level === 6 ? (
            <path d="M202 151 238 97M199 146 207 153" stroke="#ece8e7" strokeWidth="7" />
          ) : (
            <>
              <path d="M119 194 55 247" stroke="#f7f2ef" strokeWidth="7" />
              <path d="M119 194 56 247" stroke="#ff3048" strokeWidth="3" />
              <path d="M112 188 125 201" stroke="#1d1d20" strokeWidth="8" />
            </>
          )}
          {level >= 10 && (
            <>
              <path d="M201 190 263 247" stroke="#f7f2ef" strokeWidth="7" />
              <path d="M201 190 263 247" stroke="#ff3048" strokeWidth="3" />
              <path d="M207 184 194 199" stroke="#1d1d20" strokeWidth="8" />
            </>
          )}
        </g>
      )}

      {level >= 5 && (
        <g className="ninja-flames" fill="#ed1c2e" stroke="#ff5d70" strokeWidth="1.5">
          <path className="ninja-flame ninja-flame-left" d="M89 253C62 235 76 212 91 197 88 217 107 219 102 241 118 226 120 251 108 268Z" />
          <path className="ninja-flame ninja-flame-right" d="M231 253C258 235 244 212 229 197 232 217 213 219 218 241 202 226 200 251 212 268Z" />
          {level >= 10 && <path className="ninja-flame ninja-flame-center" d="M160 281C135 257 146 234 160 214 175 236 186 258 160 281Z" opacity=".8" />}
        </g>
      )}

      <ellipse cx="160" cy="279" rx="104" ry="8" fill="#000" opacity=".65" />
    </svg>
  );
}
