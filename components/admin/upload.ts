import { uploadTicket } from "@/app/admin/(panel)/noticias/actions";
export async function uploadImage(file: File) {
  const ticket = await uploadTicket(file.type, file.size);
  if ("error" in ticket) throw new Error(ticket.error);
  const answer = await fetch(ticket.url, { method: "PUT", headers: { "content-type": file.type, "cache-control": "max-age=31536000" }, body: file }).catch(() => null);
  if (!answer?.ok) throw new Error("La imagen no se subió. Revisa tu conexión e intenta de nuevo.");
  return ticket;
}
