"use client";
import { useState } from "react";
/** Pide una segunda confirmación en la misma página. */
export function ConfirmButton({ children, question }: { children: string; question: string }) {
  const [asking, setAsking] = useState(false);
  if (!asking) return <button type="button" className="btn danger" onClick={() => setAsking(true)}>{children}</button>;
  return <span className="confirm" role="group" aria-label={question}><span>{question}</span><button className="btn danger" autoFocus>Sí, {children.toLowerCase()}</button><button type="button" className="btn" onClick={() => setAsking(false)}>Cancelar</button></span>;
}
