import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL) : null;

const config: NextConfig = {
  expireTime: 60, // Pasado un minuto nadie recibe una versión guardada: se consulta la base de nuevo.
  images: {
    remotePatterns: supabase ? [new URL("/storage/v1/object/public/media/**", supabase)] : [],
    dangerouslyAllowLocalIP: supabase?.hostname === "127.0.0.1", // Solo para la base local de desarrollo.
  },
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "4.4mb" } }, // El formulario del buzón acepta archivos de hasta 4 MB.
  redirects: async () => [
    { source: "/:path*", has: [{ type: "host", value: "lanotadecami.vercel.app" }], destination: "https://lanotadecami.com/:path*", permanent: true },
  ],
  headers: async () => [
    { source: "/:path*", headers: [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    ] },
    // El editor de la portada la muestra dentro del panel.
    { source: "/vista-previa/portada", headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }] },
    { source: "/admin/:path*", headers: [
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ] },
  ],
};
export default config;
