import { useId } from "react";
import "./frequency-ninja.css";

const stages = [
  "Serenidade", "Atenção", "Foco", "Determinação", "Tensão", "Desafio",
  "Centelha", "Intensidade", "Fúria", "Tempestade", "Ira lunar",
];

function Eye({ rank, mirrored, clip }: { rank: number; mirrored?: boolean; clip: string }) {
  // Lower the inner corner and lift the outer one as the brow tenses.
  const tilt = (rank - 1) * 1.6;
  const outer = 145 - tilt * .45;
  const inner = 147 + tilt * .52;
  const opening = `M110 ${outer} Q128 ${130 + tilt * .45} 148 ${inner} Q128 158 114 151Z`;
  return <g transform={mirrored ? "translate(320 0) scale(-1 1)" : undefined}>
    <defs><clipPath id={clip}><path d={opening}/></clipPath></defs>
    <g className="lunar-lids">
      <path d={opening} fill={rank >= 7 ? "#ffad98" : "#e2bfae"} />
      <g clipPath={`url(#${clip})`}>
        <circle cx="131" cy="145" r="8.2" fill={rank >= 5 ? "#fc3750" : "#ac3346"} />
        <ellipse cx="131" cy="145" rx={rank >= 9 ? 1.8 : 3.6} ry="6" fill="#230b18"/>
        <circle cx="128.5" cy="142" r="1.6" fill="#fff3df"/>
      </g>
    </g>
    <path d={`M106 ${outer - 7} Q124 ${outer - 14} 151 ${inner - 5} L147 ${inner - 1} Q125 ${outer - 8} 106 ${outer - 4}Z`} fill="#211822"/>
    {rank >= 4 && <path d={`M139 ${inner - 13}l11 6 3 5`} fill="none" stroke="#86574f" strokeWidth="2"/>}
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
      <linearGradient id={`${id}-moon`} x2=".36" y2="1"><stop stopColor="#ffae88"/><stop offset=".43" stopColor="#fb665f"/><stop offset="1" stopColor="#9b243e"/></linearGradient>
      <linearGradient id={`${id}-cloth`} x2=".78" y2=".94"><stop stopColor="#686173"/><stop offset=".37" stopColor="#383443"/><stop offset=".72" stopColor="#211e2b"/><stop offset="1" stopColor="#111019"/></linearGradient>
      <linearGradient id={`${id}-mask`} x2=".85" y2=".65"><stop stopColor="#504955"/><stop offset=".56" stopColor="#2f2936"/><stop offset="1" stopColor="#191723"/></linearGradient>
      <linearGradient id={`${id}-skin`} y2=".4"><stop stopColor="#a77c73"/><stop offset=".42" stopColor="#d5a893"/><stop offset="1" stopColor="#8a6063"/></linearGradient>
      <pattern id={`${id}-grain`} width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#4e1a32"/></pattern>
      <clipPath id={`${id}-disc`}><circle cx="164" cy="139" r="94"/></clipPath>
    </defs>

    <circle cx="164" cy="139" r="94" fill={paint("moon")} />
    <g clipPath={paint("disc")} opacity=".22">
      <path d="M63 136Q109 115 120 80T183 35Q146 66 147 91T112 146L76 166Z M212 54Q195 82 216 86T255 111L274 74Z M198 188Q218 159 242 158L272 149 260 212 218 236Z" fill="#a04155"/>
      <path d="M69 147Q107 119 140 111Q122 173 74 188Z M208 167L264 114V211H202Z" fill={paint("grain")}/>
    </g>

    {/* Portrait cut like a woodblock print, with the hood lit from the moon at left. */}
    <path d="M66 229Q74 212 109 201L125 181H193L213 199Q245 209 255 230Q220 262 161 273Q105 263 66 229Z" fill={paint("cloth")} stroke="#201b27" strokeWidth="2"/>
    <path d="M68 229Q94 208 119 207L158 243L93 241Z" fill="#57505d"/>
    <path d="M88 241L125 219L169 250L132 259Z" fill="#302b39"/>
    <path d="M108 249L160 231L216 204L243 217Q203 220 132 259Z" fill="#45404c"/>
    <path d="M146 266L220 224L252 228Q225 254 162 273Z" fill="#201d29"/>
    <path d="M94 224L113 215M197 243L230 228" fill="none" stroke="#82727a" strokeWidth="1.4"/>

    <path d="M98 137C95 99 114 73 150 63L173 57Q215 64 224 98Q232 124 221 162L209 196L173 226L145 223L112 197Z" fill={paint("cloth")} stroke="#1b1622" strokeWidth="2.5"/>
    <path d="M100 122Q102 82 146 66L171 60Q150 72 136 88L115 100Z" fill="#88808a"/>
    <path d="M112 108Q144 75 186 71Q154 83 136 104Z" fill="#635c6a"/>
    <path d="M101 117Q143 92 211 88L220 99Q162 104 99 133Z" fill="#292532"/>
    <path d="M100 123Q143 99 216 94" fill="none" stroke="#756976" strokeWidth="1.6"/>
    <path d="M206 77Q231 97 222 136L210 146L213 112L195 111L218 103Z" fill="#191622"/>
    {rank >= 2 && <path d="M102 118Q143 94 198 91L183 97Q136 104 101 124Z" fill="#ab4255"/>}
    {rank >= 3 && <path d="M107 111Q147 89 179 87L167 92L113 112Z" fill="#d37b76"/>}
    <path d="M103 140Q123 121 160 130Q190 118 216 132L208 163L163 181L116 165Z" fill={paint("skin")} />
    <Eye rank={rank} clip={`${id}-left`} />
    <Eye rank={rank} mirrored clip={`${id}-right`} />
    <path d="M104 150L121 157Q143 163 161 150Q175 155 191 155L218 143L213 175Q208 202 169 225L151 224Q115 208 108 180Z" fill={paint("mask")} stroke="#29232c" strokeWidth="2"/>
    <path d="M110 158Q141 173 161 152L176 159Q150 167 140 180Z" fill="#69606a"/>
    <path d="M116 176L153 187L204 161Q180 180 154 191Z" fill="#201c27"/>
    <path d="M123 194L153 202L188 187L156 209Z" fill="#45404c"/>
    <path d="M158 218L200 185L214 163Q211 197 168 223Z" fill="#16141e"/>
    {rank >= 5 && <path d="M180 178l24-13-7 8-21 11Z" fill="#c04960"/>}
    {rank >= 6 && <path d="M181 188l17-11-7 9-15 8Z" fill="#f07978"/>}
    {rank >= 8 && <path d="M110 160l19 11-4 2-14-7Z" fill="#e16971"/>}
    {rank >= 9 && <path d="M149 101l11-12 12 8-10-4Z" fill="#ecada2"/>}
    {rank === 11 && <path d="M142 101l18-21 20 15-20-9Z" fill="#ffcfac"/>}
    {rank >= 7 && <Discharge rank={rank}/>}
    {rank >= 8 && <Discharge mirrored rank={rank}/>}

    <g fill="none" strokeWidth="2.6" strokeLinecap="round">
      {stages.map((stage, index) => <circle key={stage} cx="160" cy="160" r="133" pathLength="360"
        transform={`rotate(${136 + index * 25} 160 160)`} strokeDasharray="16 344"
        stroke={index < rank ? "#ffac89" : "#6a535e"} />)}
    </g>
  </svg>;
}
