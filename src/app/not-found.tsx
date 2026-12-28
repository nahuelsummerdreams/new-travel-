import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center p-6 text-center">
      <div>
        <h1 className="text-3xl font-bold">No encontramos esa página</h1>
        <p className="mt-2 text-slate-600">Puede que ya no esté publicada o que el enlace esté incompleto.</p>
        <Link className="btn mt-6" href="/">Volver al inicio</Link>
      </div>
    </main>
  );
}
