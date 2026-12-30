"use client";

export type NewRow = number;

/** Pasajeros que se cargan junto con la reserva. Las filas vacías se ignoran. */
export function NewPassengers({ rows, setRows, firstIsHolder }: { rows: NewRow[]; setRows: (r: NewRow[]) => void; firstIsHolder: boolean }) {
  return (
    <fieldset className="space-y-3">
      <legend className="label">Pasajeros nuevos</legend>
      {rows.map((key, i) => (
        <div key={key} className="rounded-2xl border border-slate-200 p-3">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold">Pasajero nuevo {i + 1}{firstIsHolder && i === 0 ? " · titular" : ""}</p>
            <button type="button" className="text-sm text-red-700 hover:underline" onClick={() => setRows(rows.filter((k) => k !== key))}>Quitar</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block"><span className="label">Nombre</span><input className="input" name="new_first" autoComplete="off" /></label>
            <label className="block"><span className="label">Apellido</span><input className="input" name="new_last" autoComplete="off" /></label>
            <label className="block"><span className="label">DNI o pasaporte</span><input className="input" name="new_dni" autoComplete="off" /></label>
            <label className="block"><span className="label">Fecha de nacimiento</span><input className="input" type="date" name="new_birth" min="1900-01-01" /></label>
          </div>
        </div>
      ))}
      <button type="button" className="btn-ghost w-full !py-3 font-bold" onClick={() => setRows([...rows, (rows.at(-1) ?? 0) + 1])}>+ Agregar {rows.length ? "otro pasajero" : "un pasajero nuevo"}</button>
      <p className="text-xs text-slate-500">Revisá nombre, apellido y DNI: después solo un socio puede corregirlos.</p>
    </fieldset>
  );
}
