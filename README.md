# La Nota de Cami

Next.js, TypeScript, Tailwind CSS y Supabase. Fases terminadas: 1 (identidad y Home), 2 (base de datos, acceso, roles y gestión de noticias) y 3 (portal público).

## Desarrollo local

Requiere Node 22 o superior y Docker.

1. `npm install`
2. `npx supabase start`: levanta la base local y aplica `supabase/migrations`.
3. Copia `.env.example` como `.env.local` y complétalo con los datos de `npx supabase status`.
4. `npm run crear-admin -- correo@dominio.com "Nombre"`: entrega el enlace para crear la primera contraseña.
5. `npm run dev` y entra a `/admin`.

## Pruebas

- `npm test`: bento, carrusel, videos, textos y limpieza de HTML.
- `npm run test:permisos`: ataca la API con cada rol. Solo corre contra la base local.

## Conectar el proyecto real de Supabase

1. `npx supabase link --project-ref REFERENCIA` y `npx supabase db push`.
2. En Authentication, desactiva el registro público de usuarios y exige contraseñas de 12 caracteres. Sin rol asignado nadie entra al panel, pero el registro no debe quedar abierto.
3. Configura las variables de `.env.example` en el hosting, con `NEXT_PUBLIC_SITE_URL` en el dominio real, y crea la primera cuenta con `npm run crear-admin`.

## Roles

| | Redacción | Edición | Administración |
|---|---|---|---|
| Escribir borradores propios y enviarlos a revisión | Sí | Sí | Sí |
| Editar, publicar, programar y archivar cualquier noticia | No | Sí | Sí |
| Categorías y buzón | No | Sí | Sí |
| Equipo, borrado definitivo | No | No | Sí |

Los permisos viven en la base (`supabase/migrations`), no solo en las pantallas.

## Cómo se actualiza el sitio

- Lo que se guarda en el panel se ve de inmediato. Una noticia programada aparece sola en menos de un minuto desde su hora.
- "La nota del día" es la noticia más reciente con frase de Cami. Sin ninguna, muestra una de Colombia, sin firma.
- "Lo más leído" aparece cuando al menos tres noticias tienen lecturas en las últimas 24 horas. Cada visitante suma una vez al día por noticia.
- La compilación lee la base: debe estar disponible y con las migraciones aplicadas antes de desplegar.
- El sitio lleva `noindex` en `app/layout.tsx` hasta conectar el dominio.

## Dónde está cada cosa

- Colores de marca: las tres primeras variables de `app/globals.css`.
- Portal público: `app/(sitio)`. Sus consultas: `lib/public-data.ts`. Bloques del Home: `lib/home.ts`.
- Páginas institucionales: `lib/pages.ts`. Busca `[COMPLETAR` para ver los datos que faltan.
- Contenido de demostración: `lib/demo.ts`. Se carga y se borra desde el inicio del panel, con rol de Administración.
- Panel: `app/admin` y `components/admin`.
