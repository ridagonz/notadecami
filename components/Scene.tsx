import type { ReactNode } from "react";
import type { SceneName } from "@/lib/cards";

/* Ilustraciones temporales en los colores de la marca. Se reemplazan por fotografías reales. */
const W = "var(--night)", C = "var(--brand-1)", P = "var(--sky)";
const G = "var(--brand-2)", E = "var(--bright)", D = "var(--ink)";

const windows = (x: number, y: number, cols: number, rows: number, dx = 22, dy = 30) =>
  Array.from({ length: cols * rows }, (_, i) =>
    (i * 7) % 5 < 3 ? <rect key={i} x={x + (i % cols) * dx} y={y + Math.floor(i / cols) * dy} width="9" height="13" fill={G} opacity={(i % 3) * 0.25 + 0.4} /> : null);

const SCENES: Record<SceneName, ReactNode> = {
  andes: <>
    <rect width="800" height="600" fill={P} /><circle cx="560" cy="190" r="78" fill={G} />
    <path d="M0 330 130 210 230 290 380 130 520 290 640 200 800 320V600H0Z" fill={E} opacity=".65" />
    <path d="M0 420 160 300 300 400 450 270 600 410 720 330 800 390V600H0Z" fill={C} />
    <path d="M0 500Q200 400 400 480T800 450V600H0Z" fill={W} />
    <path d="M330 600Q420 540 380 505T440 455" fill="none" stroke={P} strokeWidth="12" strokeLinecap="round" />
    <path d="M150 485h54v40h-54zM144 487l33-28 33 28z" fill={G} />
  </>,
  costa: <>
    <rect width="800" height="600" fill={G} /><circle cx="250" cy="260" r="100" fill={E} />
    <rect y="300" width="800" height="300" fill={C} />
    {[330, 365, 405, 450].map((y, i) => <path key={y} d={`M${120 - i * 30} ${y}h${260 + i * 50}`} stroke={P} strokeWidth={5 + i * 2} strokeLinecap="round" opacity=".75" />)}
    <path d="M800 390Q560 420 430 600H800Z" fill={P} />
    <path d="M510 330V210h40v-26h30v26h40v-26h30v26h40v-26h30v26h80v120z" fill={W} />
    <path d="M590 330v-50a28 28 0 0 1 56 0v50z" fill={E} />
    <path d="M700 600Q690 440 640 350" stroke={D} strokeWidth="18" fill="none" />
    <path d="M640 350q-90-50-140 30 70-40 140-30-70 20-70 100 30-70 70-100 60 20 90 90 0-80-90-90 70-40 140 10-50-80-140-10Z" fill={D} />
  </>,
  cable: <>
    <rect width="800" height="600" fill={E} /><rect width="800" height="300" fill={P} opacity=".7" />
    <path d="M0 260 200 150 420 270 620 120 800 230V600H0Z" fill={C} opacity=".75" />
    <path d="M0 600V390l60-30 60 30v-50l70-34 70 34v60l60-30 70 30v-60l70-30 70 30v70l60-30 70 30v-50l70-30 70 30v240z" fill={W} />
    {windows(24, 410, 34, 6)}
    <path d="M-10 0 810 190" stroke={D} strokeWidth="6" />
    <g fill={D}><path d="M395 92h10v58h-10z" /><rect x="320" y="145" width="160" height="125" rx="26" /></g>
    <path d="M338 168h56v50h-56zM406 168h56v50h-56z" fill={G} />
    <g transform="translate(585 112) scale(.45)"><path d="M55 60h12v60H55z" fill={D} /><rect y="115" width="125" height="100" rx="22" fill={D} /><path d="M16 132h93v42H16z" fill={G} /></g>
  </>,
  estadio: <>
    <rect width="800" height="600" fill={W} /><path d="M130 110 0 600h560zM670 110 800 600H240z" fill={P} opacity=".22" />
    <path d="M0 300Q400 220 800 300V430H0Z" fill={C} />
    {Array.from({ length: 90 }, (_, i) => <circle key={i} cx={(i % 30) * 28 + (i % 2) * 8} cy={310 + Math.floor(i / 30) * 32} r="8" fill={i % 4 ? E : P} opacity=".8" />)}
    <path d="M0 420h800v180H0z" fill={E} /><ellipse cx="400" cy="515" rx="150" ry="48" fill="none" stroke={G} strokeWidth="6" /><path d="M400 420v180" stroke={G} strokeWidth="6" />
    {[130, 670].map((x) => <g key={x}><path d={`M${x} 110v220`} stroke={D} strokeWidth="12" /><rect x={x - 62} y="66" width="124" height="60" rx="8" fill={D} />{[-40, 0, 40].map((d) => <circle key={d} cx={x + d} cy="96" r="14" fill={G} />)}</g>)}
  </>,
  mercado: <>
    <rect width="800" height="600" fill={C} /><path d="M0 250h800v350H0z" fill={W} />
    {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${i * 100} 90h100v130a50 50 0 0 1-100 0z`} fill={i % 2 ? G : E} />)}
    {[[60, E], [300, P], [540, G]].map(([x, f]) => <g key={x as number}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <circle key={i} cx={(x as number) + 28 + (i % 5) * 36 + (i > 4 ? 18 : 0)} cy={i > 4 ? 402 : 434} r="24" fill={f as string} stroke={W} strokeWidth="3" />)}
      <path d={`M${x} 440h200l-14 104H${(x as number) + 14}z`} fill={C} /><path d={`M${(x as number) + 6} 474h188M${(x as number) + 10} 508h180`} stroke={W} strokeWidth="5" />
    </g>)}
  </>,
  microfono: <>
    <rect width="800" height="600" fill={E} /><circle cx="400" cy="290" r="250" fill={P} opacity=".55" /><circle cx="400" cy="290" r="175" fill={G} />
    <rect x="320" y="110" width="160" height="260" rx="80" fill={W} />
    {[170, 205, 240, 275].map((y) => <path key={y} d={`M340 ${y}h120`} stroke={P} strokeWidth="7" strokeLinecap="round" />)}
    <path d="M280 270v30a120 120 0 0 0 240 0v-30M400 420v100M310 525h180" fill="none" stroke={D} strokeWidth="20" strokeLinecap="round" />
  </>,
  capitolio: <>
    <rect width="800" height="600" fill={P} /><circle cx="180" cy="150" r="64" fill={G} />
    <path d="M0 330 220 180 430 300 640 160 800 270V600H0Z" fill={E} opacity=".6" />
    <path d="M90 240h620v50H90zM110 480h580v40H110zM70 520h660v80H70z" fill={W} /><path d="M250 240 400 150l150 90z" fill={C} />
    <path d="M120 290h560v190H120z" fill={C} />
    {Array.from({ length: 8 }, (_, i) => <rect key={i} x={138 + i * 72} y="290" width="26" height="190" fill={G} />)}
    <path d="M400 150V70" stroke={D} strokeWidth="6" /><path d="M403 72q35-16 70 0v36q-35-16-70 0z" fill={W} />
  </>,
  mundo: <>
    <rect width="800" height="600" fill={W} /><circle cx="400" cy="330" r="215" fill={C} />
    <g fill="none" stroke={P} strokeWidth="4" opacity=".7"><ellipse cx="400" cy="330" rx="95" ry="215" /><ellipse cx="400" cy="330" rx="175" ry="215" /><path d="M400 115v430M185 330h430M215 220h370M215 440h370" /></g>
    <path d="M230 420Q330 110 590 250" fill="none" stroke={G} strokeWidth="9" strokeDasharray="4 20" strokeLinecap="round" />
    <circle cx="230" cy="420" r="19" fill={G} /><circle cx="590" cy="250" r="19" fill={E} />
  </>,
  teatro: <>
    <rect width="800" height="600" fill={D} /><path d="M400 0 190 520h420z" fill={G} opacity=".45" /><ellipse cx="400" cy="505" rx="215" ry="42" fill={G} />
    <path d="M385 330h30v165h-30zM355 495h90v14h-90z" fill={W} /><circle cx="400" cy="310" r="30" fill={W} />
    {[0, 1, 2, 3].map((i) => <g key={i}><path d={`M${i * 62} 0h62q14 300-${20 + i * 6} 560h-62q30-280 20-560z`} fill={i % 2 ? C : E} /><path d={`M${800 - i * 62} 0h-62q-14 300 ${20 + i * 6} 560h62q-30-280-20-560z`} fill={i % 2 ? C : E} /></g>)}
    <path d="M0 0h800v70q-50 50-100 0-50 50-100 0-50 50-100 0-50 50-100 0-50 50-100 0-50 50-100 0-50 50-100 0-50 50-100 0z" fill={C} />
    <path d="M0 545h800v55H0z" fill={W} />
  </>,
  ciudad: <>
    <rect width="800" height="600" fill={E} /><circle cx="600" cy="170" r="85" fill={G} /><path d="M0 330 180 190 350 300 560 170 800 320V600H0Z" fill={P} opacity=".6" />
    <path d="M0 600V330h110v-80h100v130h70V180h110v170h80V250h120v140h80V300h130v300z" fill={C} />
    <path d="M0 600V430h90v-60h130v90h110v-130h120v110h100v-70h120v90h130v140z" fill={W} />{windows(20, 450, 35, 5)}
  </>,
};

export function Scene({ name, className = "" }: { name: SceneName; className?: string }) {
  return (
    <svg className={`scene ${className}`} viewBox="0 0 800 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {SCENES[name]}
    </svg>
  );
}
