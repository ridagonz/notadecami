import { NewsletterAnswer } from "@/components/Newsletter";
export const metadata = { title: "Confirma tu suscripción", robots: { index: false, follow: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ t?: string }> }) {
  return <article className="sheet"><div className="column"><h1 className="sheet-title">Confirma tu suscripción</h1><div className="prose"><p>Un clic más y empiezas a recibir el boletín de La Nota de Cami.</p><NewsletterAnswer token={(await searchParams).t ?? ""} /></div></div></article>;
}
