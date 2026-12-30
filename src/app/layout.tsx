import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const text = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-text" });
const display = Outfit({ subsets: ["latin"], variable: "--font-title" });

export const metadata: Metadata = {
  title: { default: "New Travel · Gestión", template: "%s · New Travel" },
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-AR" className={`${text.variable} ${display.variable}`}><body>{children}</body></html>;
}
