"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return <><h1 className="page-title">No pudimos cargar esta página</h1><p className="empty">Es un problema temporal de conexión con el servidor. Intenta de nuevo en unos segundos.</p><button className="button" onClick={reset}>Intentar de nuevo</button></>;
}
