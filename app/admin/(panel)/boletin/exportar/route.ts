import { requireStaff } from "@/lib/auth";
import { userClient } from "@/lib/supabase/server";

const COLUMNS = ["email", "status", "source", "consent_text", "requested_at", "confirmed_at", "unsubscribed_at"] as const;
/** Un correo que empiece por =, +, - o @ se ejecutaría como fórmula al abrir el archivo en Excel. */
const cell = (value: unknown) => { const text = String(value ?? ""); return `"${(/^[=+\-@\t\r]/.test(text) ? `'${text}` : text).replaceAll('"', '""')}"`; };

export async function GET() {
  await requireStaff("admin");
  const db = await userClient();
  const lines = [COLUMNS.join(",")];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("subscribers").select(COLUMNS.join(", ")).order("requested_at").order("id").range(from, from + 999).returns<Record<string, unknown>[]>();
    if (error) return new Response("No se pudo exportar", { status: 500 });
    lines.push(...data.map((row) => COLUMNS.map((c) => cell(row[c])).join(",")));
    if (data.length < 1000) break;
  }
  return new Response(`\ufeff${lines.join("\r\n")}`, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="boletin.csv"', "cache-control": "no-store" } });
}
