"use client";

import { useEffect, useRef, useState } from "react";
import { BriefcaseBusiness, Headset } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/form";
import { PasswordField } from "@/components/login-art";
import { signIn } from "./actions";

const doors = [
  { id: "socio", name: "Panel socio", hint: "Dirección y finanzas", Icon: BriefcaseBusiness },
  { id: "recepcion", name: "Panel recepcionista", hint: "Ventas y pasajeros", Icon: Headset },
] as const;
type Door = (typeof doors)[number]["id"];

/** Se recuerda en el dispositivo el panel y el correo. La contraseña nunca: de eso se ocupa el navegador. */
export function LoginForm({ initial }: { initial: Door | null }) {
  const [door, setDoor] = useState<Door | null>(initial);
  const email = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const saved = localStorage.getItem("nt-panel");
    if (!initial && (saved === "socio" || saved === "recepcion")) setDoor(saved);
    const mail = localStorage.getItem("nt-correo");
    if (mail && email.current && !email.current.value) email.current.value = mail;
  }, [initial]);

  const choose = (id: Door) => {
    setDoor(id);
    const field = email.current;
    if (field) (field.value ? document.getElementById("password") : field)?.focus();
  };

  return (
    <div className="mt-6">
      <div role="group" aria-label="Elegí tu panel" className="relative grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 p-1">
        {door && <span aria-hidden className={`absolute inset-y-1 left-1 w-[calc(50%-0.375rem)] rounded-xl bg-brand-900 shadow-lg transition-transform duration-300 ease-out ${door === "recepcion" ? "translate-x-[calc(100%+0.25rem)]" : ""}`} />}
        {doors.map(({ id, name, hint, Icon }) => (
          <button key={id} type="button" aria-pressed={door === id} onClick={() => choose(id)}
            className={`group relative flex flex-col items-center gap-1 rounded-xl px-2 py-3 transition active:scale-95 ${door === id ? "text-white" : "text-slate-600 hover:bg-white"}`}>
            <Icon size={22} className={`transition-transform group-hover:-translate-y-0.5 ${door === id ? "text-accent" : ""}`} />
            <span className="text-sm leading-tight font-bold">{name}</span>
            <span className={`text-[11px] ${door === id ? "text-brand-100" : "text-slate-500"}`}>{hint}</span>
          </button>
        ))}
      </div>
      <ActionForm action={signIn} className="login-form mt-5 grid gap-4">
        {door && <input type="hidden" name="panel" value={door} />}
        <div><label className="label" htmlFor="email">Correo</label>
          <input ref={email} className="input !py-3" id="email" name="email" type="email" autoComplete="username" required
            onBlur={(e) => e.target.validity.valid && e.target.value && localStorage.setItem("nt-correo", e.target.value)} /></div>
        <PasswordField />
        <div onClickCapture={() => { if (door) localStorage.setItem("nt-panel", door); if (email.current?.value) localStorage.setItem("nt-correo", email.current.value); }}>
          <SubmitButton pendingLabel="Ingresando…" className="btn w-full !rounded-xl !py-3.5 !text-base shadow-lg shadow-brand-900/20 transition hover:-translate-y-0.5 active:translate-y-0">Ingresar</SubmitButton>
        </div>
        <details className="text-center text-sm text-slate-500"><summary className="cursor-pointer list-none text-brand-600 hover:underline">¿Olvidaste tu contraseña?</summary>
          <p className="pop mt-2">Pedile a un socio que te la restablezca.</p></details>
      </ActionForm>
    </div>
  );
}
