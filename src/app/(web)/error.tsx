"use client";

export default function WebError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div role="alert" className="mx-auto max-w-md px-5 py-24 text-center">
      <h1 className="text-2xl font-bold">No pudimos cargar esta página</h1>
      <p className="mt-2 text-slate-600">Probá de nuevo en unos segundos.</p>
      <button type="button" className="btn mt-5" onClick={reset}>Reintentar</button>
    </div>
  );
}
