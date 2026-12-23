"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
/** Trae lo nuevo cada minuto mientras la pestaña está a la vista, sin recargar la página. */
export function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, 60_000);
    return () => clearInterval(timer);
  }, [router]);
  return null;
}
