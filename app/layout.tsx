import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const sans = localFont({ src: "./fonts/archivo.woff2", weight: "100 900", variable: "--font-archivo", declarations: [{ prop: "font-stretch", value: "62% 125%" }] });
const voice = localFont({ src: "./fonts/newsreader-italic.woff2", weight: "200 800", style: "italic", variable: "--font-newsreader", adjustFontFallback: "Times New Roman" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "La Nota de Cami", template: "%s | La Nota de Cami" },
  description: "Noticias de Colombia contadas con rigor y empatía.",
  robots: { index: false, follow: false }, // Se retira al abrir el sitio a buscadores.
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="es-CO" className={`${sans.variable} ${voice.variable}`}><body>{children}</body></html>;
}
