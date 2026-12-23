import { NewsletterAnswer } from "@/components/Newsletter";
export const metadata = { title: "Salir del boletín", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return <article className="sheet"><div className="column"><h1 className="sheet-title">Salir del boletín</h1><div className="prose"><p>Dejarás de recibir los correos del boletín de La Nota de Cami.</p><NewsletterAnswer token={(await searchParams).t ?? ""} leave /></div></div></article>;
}
