import Link from "next/link";
import { BriefcaseBusiness, Headset } from "lucide-react";
import type { Role } from "@/lib/roles";
import { switchPanel } from "./actions";

const card = "group flex w-full flex-col items-center gap-1 rounded-2xl px-2 py-5 transition hover:-translate-y-0.5 active:scale-95";

/** Con la sesión abierta, el botón propio entra directo; el otro pide la contraseña de esa cuenta. */
export function OpenDoors({ role, name }: { role: Role; name: string }) {
  const doors = [
    { id: "socio", label: "Panel socio", mine: role === "admin", Icon: BriefcaseBusiness },
    { id: "recepcion", label: "Panel recepcionista", mine: role === "receptionist", Icon: Headset },
  ];
  return (
    <div className="pop mt-6 space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {doors.map(({ id, label, mine, Icon }) => {
          const content = (
            <>
              <Icon size={24} className={mine ? "text-accent" : ""} />
              <span className="text-sm leading-tight font-bold">{label}</span>
              <span className="text-[11px] opacity-80">{mine ? "Entrar" : "Pide contraseña"}</span>
            </>
          );
          return mine
            ? <Link key={id} href="/panel" className={`${card} bg-brand-900 text-white shadow-lg`}>{content}</Link>
            : <form key={id} action={switchPanel}><input type="hidden" name="panel" value={id} /><button className={`${card} bg-slate-200/70 text-slate-600`}>{content}</button></form>;
        })}
      </div>
      <p className="text-center text-sm text-slate-500">Sesión abierta: {name}</p>
    </div>
  );
}
