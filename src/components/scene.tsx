/** Ilustraciones originales por tipo de paisaje. No representan un lugar exacto: se reemplazan al cargar una foto. */
type Kind = "playa" | "nieve" | "sierras" | "costa" | "ciudad";

export const sceneFor = (destination: string): Kind => {
  const name = destination.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  if (/bariloche|ushuaia|esqui|calafate|angostura/.test(name)) return "nieve";
  if (/carlos paz|cordoba|sierra|merlo|salta|jujuy|mendoza|iguazu/.test(name)) return "sierras";
  if (/bernardo|mar del|gesell|pinamar|costa/.test(name)) return "costa";
  if (/floria|camboriu|rio|brasil|caribe|cancun|punta/.test(name)) return "playa";
  return "ciudad";
};

const art: Record<Kind, React.ReactNode> = {
  playa: <>
    <rect width="400" height="500" fill="#ffcf8a" /><rect width="400" height="220" fill="#ff9d5c" opacity=".55" />
    <circle cx="285" cy="150" r="58" fill="#fff3d6" />
    <path d="M0 270 C60 215 110 225 165 270 Z" fill="#14603a" /><path d="M250 270 C300 230 350 235 400 255 V270 Z" fill="#0f4d2f" />
    <rect y="268" width="400" height="140" fill="#12879a" /><path d="M0 320 q50 -14 100 0 t100 0 t100 0 t100 0 V340 H0Z" fill="#35b3bd" />
    <path d="M0 392 C90 362 210 430 400 385 V500 H0Z" fill="#f6d9a0" />
    <path d="M70 430 C78 350 68 300 92 235" stroke="#5a3b1c" strokeWidth="10" fill="none" strokeLinecap="round" />
    <g fill="#0f6308"><path d="M92 235 C55 205 25 215 8 250 C40 232 68 235 92 235Z" /><path d="M92 235 C90 190 62 172 28 180 C62 188 80 210 92 235Z" /><path d="M92 235 C115 192 150 188 178 205 C142 204 115 215 92 235Z" /><path d="M92 235 C132 225 162 245 170 280 C148 252 122 240 92 235Z" /></g>
  </>,
  nieve: <>
    <rect width="400" height="500" fill="#bfe0f5" /><circle cx="95" cy="110" r="42" fill="#fff" opacity=".85" />
    <path d="M0 330 L120 130 L210 280 L285 160 L400 330Z" fill="#4a6b86" />
    <path d="M120 130 L158 193 L138 184 L122 204 L104 180 L86 187Z M285 160 L318 210 L298 203 L283 222 L266 200 L256 208Z" fill="#fff" />
    <rect y="322" width="400" height="90" fill="#1d5f7a" /><path d="M0 395 C110 360 260 430 400 385 V500 H0Z" fill="#f4f8fb" />
    <g fill="#12502a"><path d="M40 440 l26-70 26 70Z M92 455 l20-55 20 55Z M310 445 l30-82 30 82Z M272 458 l19-52 19 52Z" /></g>
  </>,
  sierras: <>
    <rect width="400" height="500" fill="#ffe2b8" /><circle cx="200" cy="190" r="70" fill="#f4700a" opacity=".8" />
    <path d="M0 300 C70 190 150 215 215 285 C280 205 340 200 400 260 V500 H0Z" fill="#6f9a57" />
    <path d="M0 360 C90 270 190 300 260 355 C310 310 360 305 400 325 V500 H0Z" fill="#2f6f34" />
    <path d="M0 410 C120 370 260 440 400 395 V500 H0Z" fill="#08300a" />
    <path d="M215 500 C190 455 250 440 205 405 C185 388 215 370 235 362" stroke="#8fd0e0" strokeWidth="12" fill="none" strokeLinecap="round" />
  </>,
  costa: <>
    <rect width="400" height="500" fill="#8fd3f4" /><circle cx="300" cy="105" r="45" fill="#fff0b3" />
    <rect y="240" width="400" height="140" fill="#1478a0" /><path d="M0 290 q40 -12 80 0 t80 0 t80 0 t80 0 t80 0 V302 H0Z" fill="#fff" opacity=".6" />
    <path d="M0 360 C110 335 250 390 400 352 V500 H0Z" fill="#efd29a" />
    <path d="M95 455 L150 325" stroke="#5a3b1c" strokeWidth="7" strokeLinecap="round" />
    <path d="M75 340 C95 270 200 265 235 355 C210 340 190 342 175 352 C160 335 135 332 120 345 C108 333 90 332 75 340Z" fill="#f4700a" />
    <path d="M285 400 l35 -10 8 45 -35 10Z" fill="#0d6308" />
  </>,
  ciudad: <>
    <rect width="400" height="500" fill="#ffd9a8" /><circle cx="200" cy="160" r="60" fill="#f4700a" opacity=".75" />
    <g fill="#14603a"><path d="M30 340 h55 v160 h-55Z M95 290 h60 v210 h-60Z M165 360 h50 v140 h-50Z M225 260 h65 v240 h-65Z M300 320 h70 v180 h-70Z" /></g>
    <path d="M0 430 H400 V500 H0Z" fill="#08300a" />
  </>,
};

export function Scene({ destination, className = "" }: { destination: string; className?: string }) {
  return <svg aria-hidden viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className={className}>{art[sceneFor(destination)]}</svg>;
}

/** Composición panorámica para la portada mientras no haya una foto destacada. */
export function HeroScene({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" className={className}>
      <rect width="1600" height="900" fill="#ffc37d" /><rect width="1600" height="300" fill="#f9874a" opacity=".55" />
      <circle cx="1210" cy="330" r="120" fill="#fff1cf" />
      <path d="M760 520 C900 390 1010 420 1120 520Z" fill="#2c6b46" /><path d="M1240 520 C1370 410 1490 430 1600 470 V520Z" fill="#14503a" />
      <rect y="518" width="1600" height="382" fill="#0f7f93" />
      <path d="M0 610 q100 -22 200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0 t200 0 V640 H0Z" fill="#3fb6bd" opacity=".7" />
      <path d="M0 760 C330 690 760 840 1600 690 V900 H0Z" fill="#f3d49b" />
      <path d="M1420 830 C1440 690 1420 580 1460 455" stroke="#5a3b1c" strokeWidth="18" fill="none" strokeLinecap="round" />
      <g fill="#0d5a14"><path d="M1460 455 C1390 400 1315 420 1285 485 C1345 450 1400 455 1460 455Z" /><path d="M1460 455 C1455 370 1405 335 1340 350 C1405 362 1438 405 1460 455Z" /><path d="M1460 455 C1502 375 1565 368 1618 402 C1550 400 1500 420 1460 455Z" /><path d="M1460 455 C1535 438 1590 478 1605 540 C1565 490 1515 466 1460 455Z" /></g>
    </svg>
  );
}
