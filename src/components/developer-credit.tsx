import Image from "next/image";

/** Firma de Digital Studio. El logo es blanco: sobre fondos claros se oscurece con un filtro. */
export function DeveloperCredit({ onLight = false, className = "" }: { onLight?: boolean; className?: string }) {
  return (
    <p className={`flex items-center gap-2 text-xs opacity-80 ${className}`}>
      <span>Desarrollado por</span>
      <Image src="/digital-studio.png" alt="Digital Studio" width={81} height={32} className={onLight ? "brightness-0" : ""} />
    </p>
  );
}
