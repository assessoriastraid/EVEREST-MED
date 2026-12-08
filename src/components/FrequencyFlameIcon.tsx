import { useId } from "react";

const embers = [
  [203, 81], [98, 133], [189, 56], [231, 121], [115, 87], [208, 39],
  [78, 167], [239, 95], [151, 51], [84, 106], [223, 59],
];

export function FrequencyFlameIcon({ level }: { level: number }) {
  const id = useId();
  const power = Math.max(1, Math.min(11, Math.trunc(level) || 1));
  const scale = 0.68 + (power - 1) * 0.035;
  const paint = (name: string) => `url(#${id}-${name})`;

  return (
    <svg className="frequency-flame-icon" data-level={power} viewBox="0 0 320 320"
      role="img" aria-label={`Chama da frequência, nível ${power} de 11`}>
      <defs>
        <radialGradient id={`${id}-aura`}>
          <stop stopColor="#ff4121" stopOpacity=".46" />
          <stop offset=".53" stopColor="#d51c21" stopOpacity=".18" />
          <stop offset="1" stopColor="#ab132c" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-fire`} gradientUnits="userSpaceOnUse" x1="191" y1="51" x2="126" y2="262">
          <stop stopColor="#fff0bc" />
          <stop offset=".18" stopColor="#ff9d64" />
          <stop offset=".48" stopColor="#ff573e" />
          <stop offset=".76" stopColor="#e92236" />
          <stop offset="1" stopColor="#81132d" />
        </linearGradient>
        <linearGradient id={`${id}-ribbon`} x1="1" y1="0" x2=".24" y2="1">
          <stop stopColor="#ffd28a" /><stop offset=".5" stopColor="#ff6a38" /><stop offset="1" stopColor="#ff293b" />
        </linearGradient>
        <linearGradient id={`${id}-heart`} x1=".8" y1="0" x2=".25" y2="1">
          <stop stopColor="#fff9da" /><stop offset=".49" stopColor="#ffcb79" /><stop offset="1" stopColor="#ff7645" />
        </linearGradient>
      </defs>

      <ellipse className="ember-aura" cx="160" cy="175" rx={115 + power * 3} ry={105 + power * 2.7} fill={paint("aura")} />
      <g fill="none" strokeWidth="2.2" strokeLinecap="round" transform="rotate(136 160 160)">
        {Array.from({ length: 11 }, (_, i) => (
          <circle key={i} className={i < power ? "ember-level-active" : undefined} cx="160" cy="160" r="127" pathLength="360"
            stroke={i < power ? "#ffaf7a" : "#f5b1a1"} opacity={i < power ? 1 : 0.2}
            transform={`rotate(${i * 25} 160 160)`} strokeDasharray="16 344" />
        ))}
      </g>

      <g transform={`translate(160 211) scale(${scale}) translate(-160 -211)`}>
        <g className="ember-crown">
          <path fill={paint("fire")} d="M145 263C99 252 79 220 88 184C93 164 111 146 109 122C122 131 128 147 127 160C145 139 132 118 144 94C155 72 180 65 186 38C194 75 167 95 177 124C182 139 194 146 193 165C209 151 215 133 210 111C237 132 246 163 234 192C246 183 251 169 251 157C266 204 236 241 191 259L158 270Z" />
          <path fill="#a81c33" d="M109 122C115 154 92 177 98 203C101 217 109 228 123 237C99 202 120 180 127 160C128 147 122 131 109 122Z" />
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
        {/* A dark summit interrupts the luminous core, tying the mark to the journey. */}
        <path fill="#250f19" d="M98 254L132 225L144 233L166 201L187 229L196 221L225 247L190 260L158 272L127 264Z" />
        <path fill="#ffad78" d="M116 246L132 225L144 233L166 201L154 234L149 231L143 243L133 234Z" />
        <path fill="#884148" d="M166 201L187 229L196 221L215 240L196 230L186 238Z" />
      </g>

      <g fill="#ffd197">
        {embers.slice(0, power).map(([x, y], i) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className="ember-spark" style={{ animationDelay: `${-0.53 * i}s` }}
              d="M0 4Q-3 0 2 -5Q3 -1 0 4Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}
