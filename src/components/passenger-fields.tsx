export type Passenger = {
  id: string; first_name: string; last_name: string; dni: string; birth_date: string | null; nationality: string | null;
  phone: string | null; email: string | null; address: string | null; city: string | null;
  emergency_contact_name: string | null; emergency_contact_phone: string | null; notes: string | null; archived_at: string | null;
};

type Field = { name: keyof Passenger; label: string; type?: string; required?: boolean; identity?: boolean };

const groups: { title: string; fields: Field[] }[] = [
  { title: "Identidad", fields: [
    { name: "first_name", label: "Nombre", required: true, identity: true },
    { name: "last_name", label: "Apellido", required: true, identity: true },
    { name: "dni", label: "DNI o pasaporte", required: true, identity: true },
    { name: "birth_date", label: "Fecha de nacimiento", type: "date" },
    { name: "nationality", label: "Nacionalidad" },
  ] },
  { title: "Contacto", fields: [
    { name: "phone", label: "Teléfono", type: "tel" },
    { name: "email", label: "Correo", type: "email" },
    { name: "address", label: "Domicilio" },
    { name: "city", label: "Localidad" },
  ] },
  { title: "Emergencia", fields: [
    { name: "emergency_contact_name", label: "Contacto de emergencia" },
    { name: "emergency_contact_phone", label: "Teléfono de emergencia", type: "tel" },
  ] },
];

const all = groups.flatMap((g) => g.fields);

function Input({ field: f, value, lock }: { field: Field; value?: Passenger; lock: boolean }) {
  const locked = lock && f.identity;
  return (
    <div>
      <label className="label" htmlFor={f.name}>{f.label}{f.required && !locked ? " *" : ""}</label>
      <input className="input disabled:bg-slate-100 disabled:text-slate-500" id={f.name} name={f.name} type={f.type ?? "text"}
        key={value?.[f.name] ?? ""} defaultValue={value?.[f.name] ?? ""} required={f.required && !locked} disabled={locked} />
    </div>
  );
}

function Notes({ value }: { value?: Passenger }) {
  return (
    <div className="col-span-full">
      <label className="label" htmlFor="notes">Observaciones</label>
      <textarea className="input" id="notes" name="notes" rows={3} key={value?.notes ?? ""} defaultValue={value?.notes ?? ""} />
    </div>
  );
}

const Group = ({ title, fields, value, lock }: { title: string; fields: Field[]; value?: Passenger; lock: boolean }) => (
  <fieldset className="col-span-full grid gap-4 sm:grid-cols-2">
    <legend className="mb-3 text-xs font-semibold tracking-wider text-slate-500 uppercase">{title}</legend>
    {fields.map((f) => <Input key={f.name} field={f} value={value} lock={lock} />)}
  </fieldset>
);

export function PassengerFields({ value, lockIdentity = false }: { value?: Passenger; lockIdentity?: boolean }) {
  return (
    <>
      {groups.map((g) => <Group key={g.title} title={g.title} fields={g.fields} value={value} lock={lockIdentity} />)}
      <Notes value={value} />
    </>
  );
}

/** Alta: primero lo imprescindible, después el viaje (children) y el resto plegado. */
export function NewPassengerFields({ children }: { children: React.ReactNode }) {
  const essential = ["first_name", "last_name", "dni", "birth_date", "phone"];
  const pick = (name: string) => ({ ...all.find((f) => f.name === name)!, required: name !== "phone" });
  return (
    <>
      <Group title="Datos del pasajero" fields={essential.map(pick)} lock={false} />
      {children}
      <details className="col-span-full rounded-xl border border-slate-200 p-4">
        <summary className="cursor-pointer text-sm font-semibold text-brand-600">Más datos (opcional): contacto, emergencia y observaciones</summary>
        <div className="mt-4 grid gap-6">
          {groups.map((g) => {
            const rest = g.fields.filter((f) => !essential.includes(f.name));
            return rest.length ? <Group key={g.title} title={g.title} fields={rest} lock={false} /> : null;
          })}
          <Notes />
        </div>
      </details>
    </>
  );
}
