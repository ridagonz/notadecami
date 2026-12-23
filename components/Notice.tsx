"use client";
import { useEffect, useState } from "react";

export const say = (text: string) => dispatchEvent(new CustomEvent("aviso", { detail: text }));

/** Mensaje breve en la parte inferior de la pantalla. */
export function Notice() {
  const [text, setText] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const show = (e: Event) => { setText((e as CustomEvent<string>).detail); clearTimeout(timer); timer = setTimeout(() => setText(""), 5000); };
    addEventListener("aviso", show);
    return () => { removeEventListener("aviso", show); clearTimeout(timer); };
  }, []);
  return <div role="status" className="notice" data-open={Boolean(text) || undefined}>{text}</div>;
}
