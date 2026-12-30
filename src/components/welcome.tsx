"use client";

import Image from "next/image";
import { useCallback, useEffect, useState } from "react";

/** Saludo de entrada, una vez por sesión. Se cierra solo o al tocar. */
export function Welcome({ name, role, demo }: { name: string; role: string; demo: boolean }) {
  const [state, setState] = useState<"off" | "on" | "leaving">("off");
  const [date, setDate] = useState("");
  const leave = useCallback(() => {
    setState((s) => (s === "on" ? "leaving" : s));
    setTimeout(() => setState("off"), 450);
  }, []);

  useEffect(() => {
    const key = `nt-saludo:${name}:${role}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    setDate(new Intl.DateTimeFormat("es-AR", { timeZone: "America/Argentina/Buenos_Aires", weekday: "long", day: "numeric", month: "long" }).format(new Date()));
    setState("on");
    const timer = setTimeout(leave, 3400);
    return () => clearTimeout(timer);
  }, [name, role, leave]);

  if (state === "off") return null;
  const title = demo ? "Hola, te damos la bienvenida" : name === "Cristian" ? "Hola, bienvenido Cristian" : `Hola, te damos la bienvenida, ${name}`;
  return (
    <div role="status" aria-label="Bienvenida" onClick={leave} onKeyDown={leave}
      className={`welcome fixed inset-0 z-[70] grid cursor-pointer place-items-center overflow-hidden bg-brand-900 p-6 text-center text-white transition-opacity duration-500 print:hidden ${state === "leaving" ? "pointer-events-none opacity-0" : ""}`}>
      <span aria-hidden className="welcome-plane">✈</span>
      <div className="rise">
        <div className="relative mx-auto size-36">
          <span aria-hidden className="welcome-ring" /><span aria-hidden className="welcome-ring [animation-delay:.6s]" />
          <Image src="/logo.png" alt="New Travel" width={144} height={144} priority className="relative rounded-full bg-white shadow-2xl" />
        </div>
        <h2 className="mt-8 text-3xl leading-tight font-bold tracking-tight sm:text-5xl">{title}</h2>
        <p className="mt-3 text-brand-100">{demo ? `Estás en la demo, como ${role.toLowerCase()}. Los datos son inventados.` : "Gracias por ser parte de New Travel. Que tengas un gran día."}</p>
        <p className="mt-5 inline-block rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-brand-900 first-letter:uppercase">{date}</p>
      </div>
      <span aria-hidden className="welcome-bar" />
    </div>
  );
}
