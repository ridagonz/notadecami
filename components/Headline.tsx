/** Pinta en ámbar lo que va antes de los dos puntos, como en las portadas de la marca. */
export function Headline({ text }: { text: string }) {
  const cut = text.indexOf(":") + 1;
  return cut ? <><em>{text.slice(0, cut)}</em>{text.slice(cut)}</> : text;
}
