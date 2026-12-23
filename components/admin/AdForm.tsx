"use client";
import { useActionState, useState } from "react";
import { saveAd } from "@/app/admin/(panel)/pauta/actions";
import { mediaUrl } from "@/lib/env";
import { PLACEMENTS, type Ad, type Placement } from "@/lib/pauta";
import { isoToBogota } from "@/lib/texto";
import { uploadImage } from "./upload";

type Piece = { path: string; width: number; height: number };
function PieceField({ name, label, initial, onBusy }: { name: string; label: string; initial?: Piece; onBusy: (busy: boolean) => void }) {
  const [piece, setPiece] = useState(initial);
  const [note, setNote] = useState("");
  return <div className="field"><span>{label}</span>
    {piece && <img className="piece" src={mediaUrl(piece.path)} alt="Pieza actual" />}
    <input type="file" aria-label={label} accept="image/jpeg,image/png,image/webp,image/avif" onChange={async (e) => {
      const file = e.target.files?.[0]; if (!file) return;
      setNote("Subiendo imagen…"); onBusy(true);
      try {
        const { width, height } = await createImageBitmap(file).catch(() => { throw new Error("No se pudo leer la imagen."); });
        setPiece({ path: (await uploadImage(file)).path, width, height }); setNote("Imagen lista.");
      } catch (error) { setNote((error as Error).message); } finally { onBusy(false); }
    }} />
    {(["path", "width", "height"] as const).map((k) => <input key={k} type="hidden" name={`${name}_${k}`} value={piece?.[k] ?? ""} />)}
    <small role="status">{note || (piece ? `${piece.width} × ${piece.height} px` : "")}</small>
    {piece && name === "mobile" && <button type="button" className="link" onClick={() => setPiece(undefined)}>Quitar imagen</button>}
  </div>;
}

export function AdForm({ ad }: { ad?: Ad }) {
  const [state, action, pending] = useActionState(saveAd, {});
  const [placement, setPlacement] = useState<Placement>(ad?.placement ?? "superior");
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState({ advertiser: ad?.advertiser ?? "", link: ad?.link ?? "", alt: ad?.alt ?? "", starts_at: isoToBogota(ad?.starts_at ?? null), ends_at: isoToBogota(ad?.ends_at ?? null) });
  const field = (name: keyof typeof v) => ({ name, value: v[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [name]: e.target.value }) });
  return <form action={action} className="stack narrow">
    <input type="hidden" name="id" value={ad?.id ?? ""} />
    <label>Anunciante<input {...field("advertiser")} maxLength={120} required /></label>
    <label>Espacio<select name="placement" value={placement} onChange={(e) => setPlacement(e.target.value as Placement)}>{Object.entries(PLACEMENTS).map(([k, p]) => <option key={k} value={k}>{p.name}</option>)}</select><small>{PLACEMENTS[placement].hint}</small></label>
    <PieceField name="image" label="Imagen" initial={ad && { path: ad.image_path, width: ad.width, height: ad.height }} onBusy={setBusy} />
    {PLACEMENTS[placement].wide && <PieceField name="mobile" label="Imagen para celular (opcional)" initial={ad?.mobile_path ? { path: ad.mobile_path, width: ad.mobile_width!, height: ad.mobile_height! } : undefined} onBusy={setBusy} />}
    <label>Descripción de la pieza<input {...field("alt")} maxLength={300} required /><small>Incluye el texto que trae la imagen.</small></label>
    <label>Enlace<input type="url" {...field("link")} maxLength={1000} placeholder="https://" required /></label>
    <div className="two"><label>Empieza<input type="datetime-local" {...field("starts_at")} /><small>Vacío: empieza ya.</small></label><label>Termina<input type="datetime-local" {...field("ends_at")} required /><small>Hora de Bogotá.</small></label></div>
    <p role="alert" className="error">{state.error}</p>
    <div className="inline"><button className="btn main" disabled={pending || busy}>{pending ? "Guardando…" : "Guardar campaña"}</button></div>
  </form>;
}
