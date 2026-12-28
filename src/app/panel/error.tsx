"use client";

export default function PanelError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="card max-w-md">
      <h1 className="font-semibold">No pudimos cargar esta pantalla</h1>
      <p className="mt-1 text-sm text-slate-600">Revisá la conexión y volvé a intentar.</p>
      <button className="btn mt-4" onClick={reset}>Reintentar</button>
    </div>
  );
}
