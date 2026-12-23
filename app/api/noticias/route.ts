import { getList } from "@/lib/public-data";
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const from = Number(params.get("desde") ?? 0), category = params.get("categoria") ?? undefined;
  if (!Number.isInteger(from) || from < 0 || from > 5000 || (category && !/^[a-z0-9-]{1,80}$/.test(category))) return Response.json({ error: "Solicitud no válida" }, { status: 400 });
  return Response.json(await getList({ category, from }), { headers: { "cache-control": "public, s-maxage=30" } });
}
