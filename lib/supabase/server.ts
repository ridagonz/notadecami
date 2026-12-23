import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { sessionCookie, SUPABASE_KEY, SUPABASE_URL } from "@/lib/env";

/** Cliente con la sesión de la persona: la base aplica sus permisos. */
export async function userClient() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookieOptions: sessionCookie,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try { for (const { name, value, options } of list) store.set(name, value, options); }
        catch { /* Los componentes de servidor no escriben cookies; lo hace proxy.ts. */ }
      },
    },
  });
}

/** Cliente sin restricciones. Solo para invitar personas y recibir el buzón. */
export function serviceClient() {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Falta SUPABASE_SECRET_KEY en el servidor");
  return createClient(SUPABASE_URL, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
