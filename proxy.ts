import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isConfigured, sessionCookie, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

const OPEN = ["/admin/entrar", "/admin/activar"];

/** Renueva la sesión y manda al ingreso a quien no la tenga. El permiso real se valida en lib/auth.ts y en la base. */
export async function proxy(request: NextRequest) {
  if (!isConfigured) return NextResponse.next();
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims && !OPEN.includes(request.nextUrl.pathname)) {
    const redirect = NextResponse.redirect(new URL("/admin/entrar", request.url));
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  }
  return response;
}
export const config = { matcher: ["/admin/:path*", "/vista-previa/:path*"] };
