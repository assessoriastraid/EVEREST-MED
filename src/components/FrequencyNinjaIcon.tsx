import { useId, type CSSProperties, type ReactNode } from "react";
import "./frequency-ninja.css";

const ink = "#0b0b10";
const edge = "#b8aeb7";
const red = "#f31d3d";

function Pose({ level }: { level: number }) {
  switch (level) {
    case 1:
      return <>
        <path d="M127 155Q160 142 193 155L205 219Q160 236 115 219Z" fill={ink} stroke={edge} strokeWidth="2" />
        <path d="M122 211Q91 207 79 232Q68 255 122 259L160 247L198 259Q252 255 241 232Q229 207 198 211L160 229Z" fill={ink} stroke={edge} strokeWidth="2.5" />
        <path d="M137 173Q141 199 160 209Q179 199 183 173M148 203L160 217L172 203" fill="none" stroke="#efe8e8" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </>;
    case 2:
      return <>
        <path d="M124 158Q155 141 194 158L210 208L182 225L143 205L116 226L92 219L119 174Z" fill={ink} stroke={edge} strokeWidth="2.5" />
        <path d="M143 202L108 245L70 250M177 217L219 241L251 242" fill="none" stroke={ink} strokeWidth="26" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M77 251L109 247L144 206M178 216L219 242L248 243" fill="none" stroke={edge} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M117 175L94 228L75 229M199 177L231 225L248 226" fill="none" stroke={ink} strokeWidth="17" strokeLinecap="round" />
        <path d="M137 165L178 196" stroke="#f0ecec" strokeWidth="8" />
      </>;
    case 3:
      return <>
        <path d="M130 151Q162 139 192 153L207 223L184 232L143 226L119 212Z" fill={ink} stroke={edge} strokeWidth="2.5" />
        <path d="M145 219L102 253L68 254M177 224L207 261L247 261" fill="none" stroke={ink} strokeWidth="29" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M73 255L102 254L144 221M178 225L208 261L245 261" fill="none" stroke={edge} strokeWidth="2.5" strokeLinecap="round" />
        <path d="M128 166L109 216L91 225M189 166L212 217L223 222" fill="none" stroke={ink} strokeWidth="18" strokeLinecap="round" />
        <path d="M142 157L179 205" stroke="#f4eeef" strokeWidth="9" />
      </>;
    case 6:
      return <>
        <path d="M125 150Q155 137 191 149L207 195L184 225L145 217L111 194Z" fill={ink} stroke={edge} strokeWidth="2.5" />
        <path d="M140 205L84 250L54 258M177 211L218 250L270 240" fill="none" stroke={ink} strokeWidth="25" strokeLinecap="round" />
        <path d="M58 258L84 251L140 207M177 213L217 251L268 241" fill="none" stroke={edge} strokeWidth="2" strokeLinecap="round" />
        <path d="M130 162L96 196L71 200M191 163L234 175L255 171" fill="none" stroke={ink} strokeWidth="20" strokeLinecap="round" />
        <path d="M128 160L184 208" stroke="#f2e9eb" strokeWidth="9" />
      </>;
    case 8:
      return <>
        <path className="evolving-ninja-cape" d="M134 151Q95 166 44 187L78 188L49 231L97 211L73 257Q116 239 143 211L187 159Z" fill={ink} stroke={edge} strokeWidth="2" />
        <path d="M130 151Q163 139 193 154L212 211L185 229L144 218L111 211Z" fill={ink} stroke={edge} strokeWidth="2.4" />
        <path d="M145 211L106 257L73 269M179 219L222 254L255 260" fill="none" stroke={ink} strokeWidth="25" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M75 270L105 258L145 213M180 220L222 255L255 261" fill="none" stroke={edge} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M130 168L102 199L76 197M190 168L231 192L254 183" fill="none" stroke={ink} strokeWidth="18" strokeLinecap="round" />
        <path d="M141 155L187 206" stroke="#f4e9eb" strokeWidth="9" strokeLinecap="round" />
      </>;
    case 9:
      return <>
        <path className="evolving-ninja-cape" d="M133 152Q92 184 58 218L88 207L62 250L104 224L78 282Q135 262 155 215L189 158Z" fill={ink} stroke={edge} strokeWidth="2" />
        <path d="M128 151Q160 139 191 152L213 222L193 235L179 205L179 278L153 281L149 226L113 247L102 230L128 199L105 222L91 211L110 166Z" fill={ink} stroke={edge} strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M153 269L119 286L88 286M176 273L190 288L220 286" fill="none" stroke={ink} strokeWidth="20" strokeLinecap="round" />
        <path d="M94 287L122 286L152 270M178 274L190 288L219 287" fill="none" stroke={edge} strokeWidth="2" />
        <path d="M141 155L181 204" stroke="#f4e9eb" strokeWidth="9" strokeLinecap="round" />
        <path d="M110 208L130 197M176 232L193 228" stroke={red} strokeWidth="3" />
      </>;
    case 11:
      return <>
        <path className="evolving-ninja-cape" d="M130 153Q89 163 38 204L80 198L47 258L107 222L78 290L146 239L174 239L246 290L215 223L274 259L239 199L282 204Q232 164 191 153Z" fill={ink} stroke={edge} strokeWidth="2" />
        <path d="M133 153Q160 143 189 153L202 220L179 250L158 226L138 250L116 221Z" fill={ink} stroke={edge} strokeWidth="2.5" />
        <path d="M141 241L121 276L96 282M177 242L200 275L226 281" fill="none" stroke={ink} strokeWidth="24" strokeLinecap="round" />
        <path d="M99 282L121 277L142 241M178 242L200 276L224 281" fill="none" stroke={edge} strokeWidth="2" />
        <path d="M124 171L75 207L57 209M196 171L245 207L264 209" fill="none" stroke={ink} strokeWidth="22" strokeLinecap="round" />
        <path d="M58 209L75 207L125 172M195 172L245 207L262 209" fill="none" stroke={edge} strokeWidth="2" />
        <path d="M141 155L180 206" stroke="#fff0f0" strokeWidth="10" strokeLinecap="round" />
        <path d="M148 225L160 238L172 225" fill="none" stroke={red} strokeWidth="4" />
      </>;
    default: {
      const cloak = level >= 7;
      const floating = level >= 10;
      return <>
        {cloak && <path className="evolving-ninja-cape" d={level >= 10
          ? "M136 154Q92 179 53 201Q99 197 82 242Q118 218 95 279Q135 262 152 222L182 222Q210 261 268 272Q240 238 269 209Q223 218 187 153Z"
          : level === 8
            ? "M133 153Q94 173 58 199L88 195L60 241L107 218L83 271Q130 252 148 213L190 169Z"
            : "M135 151Q99 171 75 208L101 202L77 252L117 228L98 272Q143 257 159 213L186 160Z"}
          fill={ink} stroke={edge} strokeWidth="2" />}
        <path d={floating
          ? "M128 152Q160 139 191 152L214 223L198 248L184 208L189 273L165 282L157 235L145 281L120 274L130 204L113 247L93 225L107 171Z"
          : "M128 153Q160 140 191 153L212 222L192 237L183 202L187 278L166 283L158 230L147 284L125 282L132 202L113 236L93 227L105 169Z"}
          fill={ink} stroke={edge} strokeWidth="2.3" strokeLinejoin="round" />
        <path d="M141 157L183 209" fill="none" stroke="#f4e9eb" strokeWidth="10" strokeLinecap="round" />
        {level >= 7 && <path d="M107 169L135 198M191 172L213 201" stroke="#f5eaed" strokeWidth="2.2" opacity=".55" />}
        {level >= 9 && <path d="M113 227L133 219M185 220L205 229" stroke={red} strokeWidth="3" strokeLinecap="round" />}
      </>;
    }
  }
}

function Sword({ second = false, level }: { second?: boolean; level: number }) {
  const handle = second ? "M94 183L88 164" : level === 9 ? "M206 178L220 200" : level === 6 ? "M205 194L220 177" : "M205 170L218 151";
  const blade = second ? "M88 164L53 67L62 62L99 157Z" : level === 9
    ? "M220 200L268 289L277 284L230 192Z" : level === 6
      ? "M220 177L284 95L275 89L211 167Z" : "M218 151L260 66L251 61L208 142Z";
  return <g className="evolving-ninja-sword">
    <path d={blade} fill="#d8d1d6" stroke="#fff" strokeWidth="1.3" strokeLinejoin="round" />
    <path d={handle} stroke="#f31d3d" strokeWidth="9" strokeLinecap="round" />
    <path d={second ? "M78 159L102 151" : level === 9 ? "M209 202L233 190" : level === 6 ? "M210 165L224 178" : "M206 141L222 156"} stroke="#eee7eb" strokeWidth="5" strokeLinecap="round" />
    {level >= 9 && <path className="evolving-ninja-glint" d={second ? "M72 115L63 90" : level === 9 ? "M245 244L258 265" : "M234 119L247 96"} stroke="#fff" strokeWidth="2" strokeLinecap="round" />}
  </g>;
}

function Embers({ count }: { count: number }) {
  const positions = [[65, 119], [241, 103], [47, 186], [271, 172], [99, 48], [224, 45], [142, 34], [278, 123]];
  return <g className="evolving-ninja-embers" fill={red}>
    {positions.slice(0, count).map(([x, y], index) =>
      <path key={index} style={{ animationDelay: `${-index * .37}s` }} d={`M${x} ${y + 5}q-4-6 1-12q4 7-1 12Z`} />)}
  </g>;
}

export function FrequencyNinjaIcon({ level }: { level: number }) {
  const power = Math.max(1, Math.min(11, Math.trunc(level) || 1));
  const id = useId();
  const moon = power >= 7;
  const floating = power >= 10;
  const details: ReactNode = power >= 4 && <g className="evolving-ninja-scarf" fill="#d71936" stroke="#ff5269" strokeWidth="1.2">
    <path d={power >= 8
      ? "M190 148Q217 145 239 158Q258 168 277 151Q269 181 238 183Q263 196 280 188Q256 215 226 192Q205 178 180 163Z"
      : "M190 148Q213 142 226 160Q244 173 263 157Q256 181 235 182Q252 194 262 190Q241 206 222 184Q207 173 181 164Z"} />
    <path d="M190 152Q213 165 233 174" fill="none" stroke="#ff8b92" strokeWidth="2" opacity=".7" />
  </g>;

  return <svg className="evolving-ninja" data-level={power} style={{ "--ninja-level": power } as CSSProperties}
    viewBox="0 0 320 320" role="img" aria-label={`Ninja da frequência, nível ${power} de 11`}>
    <defs>
      <radialGradient id={`${id}-moon`} cx="42%" cy="38%" r="65%">
        <stop stopColor="#ff465e" /><stop offset=".54" stopColor="#d91634" /><stop offset="1" stopColor="#6c0b20" />
      </radialGradient>
      <radialGradient id={`${id}-halo`}><stop stopColor="#ef173b" stopOpacity=".34" /><stop offset="1" stopColor="#ef173b" stopOpacity="0" /></radialGradient>
      <linearGradient id={`${id}-coat`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#181820" /><stop offset=".55" stopColor="#0b0b10" /><stop offset="1" stopColor="#050509" /></linearGradient>
    </defs>
    <ellipse cx="160" cy="154" rx="139" ry="137" fill={`url(#${id}-halo)`} />
    {moon ? <g className="evolving-ninja-moon"><circle cx="160" cy="124" r={power >= 10 ? 99 : 87} fill={`url(#${id}-moon)`} />
      {power >= 9 && <><circle cx="113" cy="102" r="14" fill="#650b20" opacity=".3" /><circle cx="199" cy="87" r="22" fill="#650b20" opacity=".27" /><circle cx="190" cy="152" r="11" fill="#650b20" opacity=".24" /></>}
    </g> : <circle cx="160" cy="135" r={power <= 3 ? 59 : 68} fill={`url(#${id}-moon)`} opacity={power <= 3 ? ".25" : ".43"} />}
    {power >= 10 && <g className="evolving-ninja-aura" fill="none" stroke={red} strokeWidth="1.8">
      <path d="M40 165Q61 55 161 25Q263 51 281 165" strokeDasharray="15 11" />
      {power === 11 && <path d="M26 182Q28 41 160 15Q291 39 294 181" strokeDasharray="4 16" />}
    </g>}
    <ellipse className="evolving-ninja-shadow" cx="160" cy="295" rx={floating ? 56 : 76} ry="7" fill="#020205" opacity=".72" />
    <g className={floating ? "evolving-ninja-figure is-floating" : "evolving-ninja-figure"}>
      {power >= 5 && <Sword level={power} />}
      {power >= 8 && <Sword second level={power} />}
      <g className="evolving-ninja-pose">
        <Pose level={power} />
        {power >= 7 && <path className="evolving-ninja-hat" d={power === 11 ? "M83 86L160 33L238 86Q160 99 83 86Z" : "M91 86L160 45L230 86Q160 98 91 86Z"} fill={ink} stroke={edge} strokeWidth="2.5" />}
        <g className="evolving-ninja-head" transform={power <= 2 ? "translate(18 19) scale(.89)" : power === 6 ? "rotate(-7 160 108)" : undefined}>
          <path d="M105 71Q160 36 215 71Q221 111 201 145Q182 159 160 161Q138 159 119 145Q99 111 105 71Z" fill={`url(#${id}-coat)`} stroke={edge} strokeWidth="2.7" strokeLinejoin="round" />
          <path d="M106 90Q160 75 214 90" fill="none" stroke="#34313b" strokeWidth="4" />
          <path d="M121 132Q160 149 199 132" fill="none" stroke="#34313b" strokeWidth="2" opacity=".65" />
          <g className="evolving-ninja-eyes" fill={red}>
            <path d="M119 103Q138 105 153 118Q136 121 122 115Z" />
            <path d="M201 103Q182 105 167 118Q184 121 198 115Z" />
          </g>
          {power >= 9 && <path d="M152 126L160 133L168 126" fill="none" stroke="#a22a3d" strokeWidth="2" />}
        </g>
        {details}
      </g>
    </g>
    {power >= 7 && <Embers count={power - 5} />}
  </svg>;
}
