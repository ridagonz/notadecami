const zone = { timeZone: "America/Bogota" } as const;
const time = new Intl.DateTimeFormat("es-CO", { ...zone, hour: "numeric", minute: "2-digit", hour12: true });
const day = new Intl.DateTimeFormat("es-CO", { ...zone, day: "numeric", month: "short" });

/** Normaliza los espacios especiales: Node y el navegador no siempre usan los mismos. */
const clean = (s: string) => s.replace(/\s/g, " ");

export function PostTime({ date, full, short }: { date: string; full?: boolean; short?: boolean }) {
  const d = new Date(date);
  // En listas cortas: la hora si es de las últimas 24 horas; si no, el día.
  const text = full ? `${day.format(d)}, ${time.format(d)}` : short && Date.now() - d.getTime() > 864e5 ? day.format(d) : time.format(d);
  return <time dateTime={date} suppressHydrationWarning>{clean(text)}</time>;
}
