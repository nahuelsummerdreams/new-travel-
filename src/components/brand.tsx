import Image from "next/image";

/** A tamaño chico el texto del logo no se lee: se acompaña con el nombre tipografiado. */
export function Brand() {
  return (
    <div className="flex items-center gap-3 px-1">
      <Image src="/logo.png" alt="" width={44} height={44} priority className="rounded-full" />
      <p className="text-base font-extrabold tracking-wide uppercase">New <span className="text-accent">Travel</span></p>
    </div>
  );
}
