"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

export function PasswordField() {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label className="label" htmlFor="password">Contraseña</label>
      <div className="relative">
        <input className="input pr-11" id="password" name="password" type={visible ? "text" : "password"} autoComplete="current-password" required />
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} aria-pressed={visible}
          className="absolute inset-y-0 right-0 px-3 text-slate-500 hover:text-brand-600">{visible ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </div>
    </div>
  );
}

/** Rutas aéreas decorativas. */
export function RouteMap() {
  return (
    <svg aria-hidden viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" fill="none">
      <g stroke="#7fd1a0" strokeOpacity=".35" strokeWidth="1.5" strokeDasharray="2 9" strokeLinecap="round">
        <path d="M-20 640 C120 420 300 380 470 150" /><path d="M40 190 C200 90 390 130 640 330" /><path d="M90 760 C250 560 420 620 620 500" /><path d="M470 150 C520 280 530 400 500 560" />
      </g>
      <g fill="#7fd1a0">{[[470, 150], [40, 190], [90, 760], [500, 560]].map(([x, y]) => (
        <g key={`${x}-${y}`}><circle cx={x} cy={y} r="3.5" /><circle cx={x} cy={y} r="11" fill="none" stroke="#7fd1a0" strokeOpacity=".35" /></g>
      ))}</g>
      <path transform="translate(268 127) rotate(98) scale(1.3)" fill="#f4700a" d="M0-12 2.5-3 12 2v2.5L2.5 2 2 8l3 2.5V12L0 10.5-5 12v-1.5L-2 8l-.5-6L-12 4.500V2l9.500-5Z" />
    </svg>
  );
}
