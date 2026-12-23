import { createHmac } from "node:crypto";
import { serviceClient } from "@/lib/supabase/server";

const BOTS = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|headless|lighthouse|curl|wget|python|axios|node-fetch/i;
const done = () => new Response(null, { status: 204 });

export async function POST(request: Request) {
  const secret = process.env.SUPABASE_SECRET_KEY, agent = request.headers.get("user-agent") ?? "";
  if (!secret || !agent || BOTS.test(agent) || request.headers.get("sec-fetch-site") === "cross-site") return done();
  const id = (await request.text()).slice(0, 40);
  if (!/^[0-9a-f-]{36}$/.test(id)) return done();
  const ip = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());
  // La fecha dentro de la huella impide seguir a una persona de un día a otro.
  const who = createHmac("sha256", secret).update(`${day}|${ip}|${agent}`).digest("hex");
  const { error } = await serviceClient().rpc("register_view", { target: id, who });
  if (error) console.error("visita", error.message);
  return done();
}
