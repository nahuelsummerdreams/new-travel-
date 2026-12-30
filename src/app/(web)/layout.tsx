import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Assistant } from "@/components/assistant";
import { DeveloperCredit } from "@/components/developer-credit";
import { WhatsAppButton, priceNote } from "@/components/web";
import { getSite } from "@/lib/public-data";

// Publicar o despublicar desde el panel se ve al instante: no se guarda en caché.
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "New Travel · Nuevas experiencias", template: "%s · New Travel" },
  description: "Viajes grupales y paquetes turísticos de New Travel. Mirá las próximas salidas y consultanos.",
  robots: { index: true, follow: true },
};

const links = [["/", "Inicio"], ["/destinos", "Destinos"], ["/paquetes", "Paquetes"], ["/salidas", "Próximas salidas"], ["/ofertas", "Ofertas"], ["/nosotros", "Nosotros"], ["/contacto", "Contacto"]];

export default async function WebLayout({ children }: { children: React.ReactNode }) {
  const site = await getSite();
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-black/5 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-2">
          <Link href="/" className="flex items-center gap-2 font-extrabold tracking-wide uppercase">
            <Image src="/logo.png" alt="" width={44} height={44} priority />
            <span className="text-brand-900">New <span className="text-accent-ink">Travel</span></span>
          </Link>
          <nav aria-label="Sitio" className="flex max-w-full gap-4 overflow-x-auto py-1 text-sm font-medium whitespace-nowrap">
            {links.map(([href, label]) => <Link key={href} href={href} className="text-slate-700 hover:text-brand-600">{label}</Link>)}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="bg-brand-900 px-5 py-10 text-sm text-brand-100">
        <div className="mx-auto max-w-6xl space-y-2">
          <p className="font-extrabold tracking-wide text-white uppercase">New <span className="text-accent">Travel</span></p>
          <p className="max-w-2xl">{priceNote}</p>
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2"><DeveloperCredit /><span className="flex gap-4 text-xs text-brand-100/70"><Link href="/creditos" className="hover:underline">Créditos de fotos</Link><Link href="/panel" className="hover:underline">Acceso del equipo</Link></span></div>
        </div>
      </footer>
      <Assistant area="web" whatsapp={site.whatsapp} />
      {site.whatsapp && (
        <WhatsAppButton number={site.whatsapp} message="Hola New Travel, quiero consultar por un viaje." label="WhatsApp"
          className="fixed right-4 bottom-4 z-30 shadow-xl" />
      )}
    </div>
  );
}
