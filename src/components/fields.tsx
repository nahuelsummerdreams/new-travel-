type Base = { name: string; label: string; wide?: boolean };

// La etiqueta envuelve al campo: funciona aunque el mismo formulario se repita en la página.

export function Field({ name, label, wide, value, unique, ...props }: Base & { value?: string | number | null; unique?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value">) {
  return (
    <div className={wide ? "col-span-full" : ""}>
      <label className="block"><span className="label">{label}{props.required ? " *" : ""}</span>
        <input className="input" name={name} key={String(value ?? "")} defaultValue={value ?? ""} id={unique ? undefined : name} {...props} /></label>
    </div>
  );
}

export function Area({ name, label, value, rows = 3 }: Base & { value?: string | null; rows?: number }) {
  return (
    <div className="col-span-full">
      <label className="block"><span className="label">{label}</span>
        <textarea className="input" name={name} rows={rows} key={value ?? ""} defaultValue={value ?? ""} /></label>
    </div>
  );
}

export function Select({ name, label, value, options, unique }: Base & { value: string; options: Record<string, string>; unique?: boolean }) {
  return (
    <div>
      <label className="block"><span className="label">{label}</span>
        <select className="input" id={unique ? undefined : name} name={name} key={value} defaultValue={value}>
          {Object.entries(options).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select></label>
    </div>
  );
}

export function Check({ name, label, checked }: { name: string; label: string; checked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" className="size-4 accent-brand-600" name={name} key={String(checked)} defaultChecked={checked} /> {label}
    </label>
  );
}

export function Badge({ children, tone = "slate" }: { children: React.ReactNode; tone?: "slate" | "green" | "orange" | "red" }) {
  const tones = { slate: "bg-slate-100 text-slate-700", green: "bg-brand-100 text-brand-900", orange: "bg-orange-100 text-orange-900", red: "bg-red-100 text-red-800" };
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}
