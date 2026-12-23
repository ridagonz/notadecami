export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY);
export const mediaUrl = (path: string) => `${SUPABASE_URL}/storage/v1/object/public/media/${path}`;
/** La sesión solo la lee el servidor: JavaScript del navegador no puede robarla. */
export const sessionCookie = { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/" } as const;
