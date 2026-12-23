// Crea la primera cuenta de administración. Uso: npm run crear-admin -- correo@dominio.com "Nombre"
import { createClient } from "@supabase/supabase-js";
const [email, name = ""] = process.argv.slice(2);
if (!email) { console.error('Uso: npm run crear-admin -- correo@dominio.com "Nombre"'); process.exit(1); }
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.generateLink({ type: "invite", email, options: { data: { full_name: name } } });
if (error) { console.error("No se pudo crear:", error.message); process.exit(1); }
const saved = await db.from("profiles").update({ role: "admin" }).eq("id", data.user.id).select().single();
if (saved.error) { console.error("La cuenta existe, pero no recibió el rol:", saved.error.message); process.exit(1); }
console.log(`Abre este enlace para crear la contraseña (vence en 1 hora):\n${process.env.NEXT_PUBLIC_SITE_URL}/admin/activar?tipo=invite&token=${data.properties.hashed_token}`);
