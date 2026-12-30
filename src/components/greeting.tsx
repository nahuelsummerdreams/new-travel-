"use client";

import { useEffect, useState } from "react";

const zone = "America/Argentina/Buenos_Aires";

/** Saludo según la hora de Argentina, con fecha y reloj. */
export function Greeting({ name, initial }: { name: string; initial: string }) {
  const [now, setNow] = useState(() => new Date(initial));
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const timer = setInterval(tick, 10_000);
    return () => clearInterval(timer);
  }, []);
  const hour = Number(new Intl.DateTimeFormat("es-AR", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(now));
  const hello = hour >= 6 && hour < 13 ? "Buenos días" : hour >= 13 && hour < 20 ? "Buenas tardes" : "Buenas noches";
  const date = new Intl.DateTimeFormat("es-AR", { timeZone: zone, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(now);
  const time = new Intl.DateTimeFormat("es-AR", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{hello}, {name}</h1>
      <p suppressHydrationWarning className="mt-1 flex flex-wrap items-center gap-2 text-sm">
        <span className="first-letter:uppercase">{date}</span>
        <time suppressHydrationWarning className="rounded-full bg-brand-900 px-2.5 py-0.5 font-bold text-white tabular-nums">{time} h</time>
      </p>
    </div>
  );
}
