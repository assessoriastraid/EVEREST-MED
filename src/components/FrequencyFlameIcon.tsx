import { useId } from "react";

const embers = [
  [203, 81], [98, 133], [189, 56], [231, 121], [115, 87], [208, 39],
  [78, 167], [239, 95], [151, 51], [84, 106], [223, 59],
];

const palettes = {
  ember: { light: "#ffd7aa", mid: "#ff6549", edge: "#d92042", deep: "#66142c", core: "#ffe5b7", spark: "#ff9277", ring: "#fb806a", glow: "#ec2443" },
  warm: { light: "#fff0bc", mid: "#ff784a", edge: "#e92236", deep: "#81132d", core: "#fff9da", spark: "#ffd197", ring: "#ffaf7a", glow: "#ff4121" },
  gold: { light: "#fffbe2", mid: "#ffbf67", edge: "#f75c32", deep: "#90212d", core: "#ffffff", spark: "#ffe4a8", ring: "#ffd18c", glow: "#ff8d27" },
  violet: { light: "#fff0ee", mid: "#fa76d4", edge: "#bd3ee8", deep: "#5c1a8f", core: "#ffe8fa", spark: "#ffb7ed", ring: "#e4a0ff", glow: "#a148e8" },
  blue: { light: "#f3ffff", mid: "#7ee9ff", edge: "#298df5", deep: "#16409d", core: "#ffffff", spark: "#a4f3ff", ring: "#86dcff", glow: "#2d9bf7" },
  legendary: { light: "#ffffff", mid: "#9afff3", edge: "#22bff4", deep: "#473eac", core: "#ffffff", spark: "#ffe6a6", ring: "#ffdc98", glow: "#46dbea" },
} as const;

export function FrequencyFlameIcon({ level }: { level: number }) {
  const id = useId();
  const power = Math.max(1, Math.min(11, Math.trunc(level) || 1));
  const scale = 0.62 + (power - 1) * 0.042;
  const colors = power === 11 ? palettes.legendary : power >= 9 ? palettes.blue : power >= 7 ? palettes.violet : power >= 5 ? palettes.gold : power >= 3 ? palettes.warm : palettes.ember;
  const paint = (name: string) => `url(#${id}-${name})`;

  return (
    <svg className="frequency-flame-icon" data-level={power} viewBox="0 0 320 320"
      role="img" aria-label={`Chama da frequência, nível ${power} de 11${power >= 9 ? ", azul" : ""}`}>
      <defs>
        <radialGradient id={`${id}-aura`}>
          <stop stopColor={colors.glow} stopOpacity=".56" />
          <stop offset=".53" stopColor={colors.edge} stopOpacity=".19" />
          <stop offset="1" stopColor={colors.deep} stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-fire`} gradientUnits="userSpaceOnUse" x1="191" y1="51" x2="126" y2="262">
          <stop stopColor={colors.light} />
          <stop offset=".2" stopColor={colors.mid} />
          <stop offset=".58" stopColor={colors.edge} />
          <stop offset="1" stopColor={colors.deep} />
        </linearGradient>
        <linearGradient id={`${id}-ribbon`} x1="1" y1="0" x2=".24" y2="1">
          <stop stopColor={colors.light} /><stop offset=".5" stopColor={colors.mid} /><stop offset="1" stopColor={colors.edge} />
        </linearGradient>
        <linearGradient id={`${id}-heart`} x1=".8" y1="0" x2=".25" y2="1">
          <stop stopColor={colors.core} /><stop offset=".49" stopColor={colors.light} /><stop offset="1" stopColor={colors.mid} />
        </linearGradient>
        {power === 11 && <linearGradient id={`${id}-legend`} gradientUnits="userSpaceOnUse" x1="160" y1="65" x2="160" y2="258">
          <stop stopColor="#eaffff" /><stop offset=".46" stopColor="#84fcf2" /><stop offset="1" stopColor="#1786ed" />
        </linearGradient>}
      </defs>

      <ellipse className="ember-aura" cx="160" cy="175" rx={115 + power * 3} ry={105 + power * 2.7} fill={paint("aura")} />
      {power === 11 && <g className="legend-corona" fill="none" stroke="#ffdc98">
        <circle cx="160" cy="160" r="116" strokeWidth="1" opacity=".55" />
        <circle cx="160" cy="160" r="105" strokeWidth="2" strokeDasharray="46 64" opacity=".67" />
        <path d="M160 28v18M151 37h18M160 274v18M151 283h18M28 160h18M37 151v18M274 160h18M283 151v18" strokeWidth="1.5" strokeLinecap="round" opacity=".7" />
      </g>}
      {power >= 7 && <g className="ember-energy" fill="none" stroke={colors.ring} strokeWidth={power >= 10 ? 2 : 1.3}>
        <ellipse cx="160" cy="169" rx="106" ry="99" strokeDasharray="12 26" opacity=".58" />
        {power >= 9 && <ellipse cx="160" cy="169" rx="113" ry="106" strokeDasharray="4 30" opacity=".7" />}
      </g>}
      <g fill="none" strokeWidth="2.2" strokeLinecap="round" transform="rotate(136 160 160)">
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} className={i < power ? "ember-level-active" : undefined} cx="160" cy="160" r="127" pathLength="360"
            stroke={i < power ? colors.ring : "#f5b1a1"} opacity={i < power ? 1 : 0.2}
            transform={`rotate(${i * 25} 160 160)`} strokeDasharray="16 344" />
        ))}
      </g>

      {power === 11 && <g className="legend-wings" fill={paint("legend")} opacity=".88">
        <path d="M123 249C87 247 61 224 58 190C55 165 72 148 72 121C83 139 91 149 91 166C103 145 88 127 104 105C104 132 121 137 120 163C101 188 108 217 123 249Z" />
        <path d="M197 249C233 247 259 224 262 190C265 165 248 148 248 121C237 139 229 149 229 166C217 145 232 127 216 105C216 132 199 137 200 163C219 188 212 217 197 249Z" />
        <path fill="none" stroke="#ffe6a6" strokeWidth="2.2" strokeLinecap="round" d="M62 194C63 169 76 151 72 121M258 194C257 169 244 151 248 121" />
      </g>}
      <g transform={`translate(160 211) scale(${scale}) translate(-160 -211)`}>
        <g className="ember-crown">
          <path fill={paint("fire")} d="M145 263C99 252 79 220 88 184C93 164 111 146 109 122C122 131 128 147 127 160C145 139 132 118 144 94C155 72 180 65 186 38C194 75 167 95 177 124C182 139 194 146 193 165C209 151 215 133 210 111C237 132 246 163 234 192C246 183 251 169 251 157C266 204 236 241 191 259L158 270Z" />
          <path fill={colors.deep} d="M109 122C115 154 92 177 98 203C101 217 109 228 123 237C99 202 120 180 127 160C128 147 122 131 109 122Z" />
          <path fill={paint("ribbon")} d="M128 247C107 225 106 202 122 181C137 162 153 151 156 130C168 149 161 164 151 180C177 163 183 144 177 124C191 142 209 160 201 180C198 193 188 203 187 215C206 199 224 195 230 173C240 211 209 243 184 255L157 265Z" />
          <path className="ember-heart" fill={paint("heart")} d="M138 245C125 222 137 206 154 191C165 181 174 172 176 158C187 179 178 194 168 207C183 200 191 193 195 186C198 210 178 220 178 236C186 233 193 227 198 220C193 240 175 254 158 262Z" />
          {power >= 2 && <path className="ember-tongue" fill={paint("ribbon")} d="M112 236C102 221 106 208 109 197C112 213 122 221 112 236Z" />}
          {power >= 3 && <path className="ember-tongue" fill={paint("fire")} d="M128 163C116 149 122 134 121 119C137 135 137 151 128 163Z" />}
          {power >= 4 && <path className="ember-tongue" fill={paint("fire")} d="M89 218C70 202 66 184 72 164C73 184 88 192 89 218Z" />}
          {power >= 5 && <path className="ember-tongue" fill={paint("ribbon")} d="M225 218C246 202 246 186 239 170C239 190 224 196 225 218Z" />}
          {power >= 6 && <path className="ember-tongue" fill={paint("heart")} d="M157 150C153 134 165 118 163 103C177 121 172 139 157 150Z" />}
          {power >= 7 && <path className="ember-tongue" fill={paint("ribbon")} d="M198 118C187 101 203 86 202 70C219 91 204 107 198 118Z" />}
          {power >= 8 && <path className="ember-tongue" fill={paint("fire")} d="M105 151C91 138 100 120 94 110C112 123 117 141 105 151Z" />}
          {power >= 9 && <path className="ember-tongue" fill={paint("ribbon")} d="M221 160C220 140 234 131 231 115C246 134 236 151 221 160Z" />}
          {power >= 10 && <path className="ember-tongue" fill={paint("heart")} d="M231 131C229 114 246 103 244 86C258 107 242 122 231 131Z" />}
          {power >= 11 && <path className="ember-tongue" fill={paint("heart")} d="M177 92C169 72 186 55 183 35C202 57 193 79 177 92Z" />}
        </g>
        {power === 11 && <path className="legend-core" fill={paint("legend")} d="M149 250C127 226 133 204 151 185C164 171 170 154 165 135C187 157 183 181 172 198C194 188 202 174 202 156C218 191 201 226 175 251L158 262Z" />}
        {/* A dark summit interrupts the luminous core, tying the mark to the journey. */}
        <path fill="#250f19" d="M98 254L132 225L144 233L166 201L187 229L196 221L225 247L190 260L158 272L127 264Z" />
        <path fill={colors.light} d="M116 246L132 225L144 233L166 201L154 234L149 231L143 243L133 234Z" />
        <path fill={colors.deep} d="M166 201L187 229L196 221L215 240L196 230L186 238Z" />
      </g>

      <g fill={colors.spark}>
        {embers.slice(0, power).map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className="ember-spark" style={{ animationDelay: `${-0.53 * i}s` }}
              d="M0 4Q-3 0 2 -5Q3 -1 0 4Z" />
          </g>
        ))}
      </g>
      {power >= 10 && <g className="ember-flashes" fill="none" stroke={colors.light} strokeWidth="2" strokeLinecap="round">
        <path d="M75 123l-9-10 7-6-10-12" />
        <path d="M243 95l12-11-5-8 12-9" />
        {power === 11 && <path d="M67 192l-13-5 5-9-10-7" />}
      </g>}
      {power === 11 && <g className="legend-stars" fill="#eaffff">
        <path d="M71 85l3-9 3 9 9 3-9 3-3 9-3-9-9-3Z" />
        <path d="M241 62l2-7 2 7 7 2-7 2-2 7-2-7-7-2Z" />
        <path d="M256 224l2-7 2 7 7 2-7 2-2 7-2-7-7-2Z" />
      </g>}
    </svg>
  );
}
