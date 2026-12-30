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
