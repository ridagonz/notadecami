"use client";
import { useEffect } from "react";
/** Cuenta la lectura después de 5 segundos con la página a la vista. Cada visita suma una vez al día. */
export function CountView({ id }: { id: string }) {
  useEffect(() => {
    let left = 5;
    const timer = setInterval(() => {
      if (document.hidden || --left > 0) return;
      clearInterval(timer);
      navigator.sendBeacon("/api/vista", id);
    }, 1000);
    return () => clearInterval(timer);
  }, [id]);
  return null;
}
