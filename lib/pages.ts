/** Páginas institucionales. Los datos que faltan van marcados con [COMPLETAR]: no se inventan. */
type Page = { title: string; description: string; html: string };
const DATA_OWNER = "<strong>[COMPLETAR: nombre o razón social, NIT o cédula, dirección y ciudad]</strong>";
const EMAIL = "<strong>[COMPLETAR: correo de contacto]</strong>";

export const PAGES: Record<string, Page> = {
  "quien-es-cami": { title: "Quién es Cami", description: "La persona detrás de La Nota de Cami.", html: `
<p><strong>[COMPLETAR: presentación de Cami en dos o tres párrafos: quién es, desde dónde informa y qué temas cubre.]</strong></p>
<p>La Nota de Cami cuenta noticias de Colombia con rigor y empatía, en este portal y en sus cuentas de Instagram y TikTok.</p>
<h2>Trayectoria</h2><p><strong>[COMPLETAR: formación y experiencia, solo con datos verificables.]</strong></p>` },
  "equipo-editorial": { title: "Equipo editorial", description: "Quiénes hacen La Nota de Cami.", html: `
<p>Las notas firmadas como "Cami" las prepara ella. Las firmadas como "Equipo La Nota de Cami" son trabajo conjunto de la redacción.</p>
<ul><li><strong>Dirección:</strong> [COMPLETAR: nombre y cargo]</li><li><strong>Edición:</strong> [COMPLETAR]</li><li><strong>Redacción:</strong> [COMPLETAR]</li></ul>` },
  "politica-editorial": { title: "Política editorial", description: "Cómo se elige, verifica y publica cada nota.", html: `
<h2>Qué publicamos</h2><p>Noticias de interés público sobre Colombia y sus regiones. La opinión y el análisis se publican identificados como tales.</p>
<h2>Verificación y fuentes</h2><p>Cada nota se contrasta antes de publicarse y enlaza las fuentes que consultó. Si un dato no se ha podido confirmar, la nota lo dice.</p>
<h2>Inteligencia artificial</h2><p>Una persona del equipo revisa y aprueba todo lo que se publica. Cuando una imagen se crea o se altera con inteligencia artificial, se indica junto a la imagen.</p>
<h2>Publicidad</h2><p>El contenido pagado se identifica como "Publicidad" y no decide qué noticias se cubren.</p>
<h2>Independencia</h2><p><strong>[COMPLETAR: propiedad del medio y fuentes de financiación.]</strong></p>` },
  "politica-de-correcciones": { title: "Política de correcciones", description: "Qué hacemos cuando nos equivocamos.", html: `
<p>Los errores se corrigen lo antes posible. Si el cambio afecta los hechos de la nota, se agrega al final un apartado "Corrección" que explica qué se cambió y cuándo.</p>
<p>Los ajustes de ortografía o redacción que no cambian el sentido se hacen sin aviso.</p>
<h2>Cómo reportar un error</h2><p>Usa el formulario <a href="/#enviar">Envíale una nota a Cami</a> con el enlace de la noticia y el dato que se debe revisar.</p>` },
  contacto: { title: "Contacto", description: "Cómo comunicarte con La Nota de Cami.", html: `
<ul><li><strong>Historias y correcciones:</strong> <a href="/#enviar">Envíale una nota a Cami</a></li><li><strong>Correo:</strong> ${EMAIL}</li><li><strong>Instagram:</strong> <a href="https://www.instagram.com/lanotadecami/">@lanotadecami</a></li><li><strong>TikTok:</strong> <a href="https://www.tiktok.com/@lanotadecami">@lanotadecami</a></li></ul>` },
  pauta: { title: "Pauta con nosotros", description: "Publicidad en La Nota de Cami.", html: `
<p>La Nota de Cami recibe pauta en el portal y en sus redes. Todo contenido pagado se publica identificado como "Publicidad".</p>
<p>Para recibir formatos y tarifas, escribe a <strong>[COMPLETAR: correo comercial]</strong> con el nombre de la marca, las fechas y el objetivo de la campaña.</p>` },
  privacidad: { title: "Política de privacidad", description: "Qué datos recoge este sitio y para qué.", html: `
<p>Vigente desde <strong>[COMPLETAR: fecha]</strong>. Responsable: ${DATA_OWNER}.</p>
<h2>Datos que entregas</h2><p>En el formulario "Envíale una nota a Cami" recibimos tu nombre, tu correo o celular, tu mensaje y el archivo que adjuntes. Los usamos para revisar la historia y contactarte sobre ella. No se publican sin tu autorización.</p>
<p>Si te suscribes al boletín guardamos tu correo, la fecha, la página desde la que te suscribiste y el texto de la autorización. Lo usamos solo para enviártelo. Cada correo incluye un enlace para darte de baja.</p>
<h2>Datos que se generan al visitar</h2><p>Para calcular lo más leído y frenar envíos abusivos, transformamos tu dirección IP en un código que no permite leerla. El de las visitas cambia cada día. No guardamos la dirección IP en nuestra base de datos.</p>
<h2>Cookies y terceros</h2><p>Este sitio no usa cookies de publicidad: los anuncios son imágenes propias que enlazan al anunciante. El panel del equipo usa una cookie para mantener la sesión. Los videos de Instagram y TikTok se cargan solo cuando los reproduces; desde ese momento se aplican las políticas de esas redes.</p>
<h2>Conservación</h2><p><strong>[COMPLETAR: cuánto tiempo se guardan las notas recibidas.]</strong></p>
<p>Para ejercer tus derechos, consulta <a href="/tratamiento-de-datos">Tratamiento de datos personales</a>.</p>` },
  "tratamiento-de-datos": { title: "Tratamiento de datos personales", description: "Tus derechos según la Ley 1581 de 2012.", html: `
<p>Esta política aplica la Ley 1581 de 2012 y sus normas reglamentarias. Responsable del tratamiento: ${DATA_OWNER}. Contacto: ${EMAIL}.</p>
<h2>Finalidad</h2><p>Recibir historias, verificar la información y contactar a quien la envía. Enviar el boletín a quien se suscribe.</p>
<h2>Tus derechos</h2><ul><li>Conocer, actualizar y rectificar tus datos.</li><li>Pedir prueba de la autorización que diste.</li><li>Saber cómo se han usado.</li><li>Revocar la autorización o pedir que se eliminen, cuando no exista un deber legal de conservarlos.</li><li>Presentar quejas ante la Superintendencia de Industria y Comercio.</li><li>Consultar tus datos de forma gratuita.</li></ul>
<h2>Cómo ejercerlos</h2><p>Escribe a ${EMAIL} con tu nombre, el dato de contacto que usaste y tu solicitud. Las consultas se responden en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, con las prórrogas que permite la ley.</p>
<p>Vigente desde <strong>[COMPLETAR: fecha]</strong>.</p>` },
  terminos: { title: "Términos y condiciones", description: "Condiciones de uso del sitio.", html: `
<p>Vigentes desde <strong>[COMPLETAR: fecha]</strong>. Titular del sitio: ${DATA_OWNER}.</p>
<h2>Uso del contenido</h2><p>Puedes compartir los enlaces a las noticias y citar fragmentos mencionando la fuente. Para reproducir una nota completa o usar imágenes necesitas autorización.</p>
<h2>Material que envías</h2><p>Al enviar una historia declaras que puedes compartir ese material y autorizas al equipo a revisarlo. El envío no garantiza su publicación.</p>
<h2>Enlaces externos</h2><p>Las notas enlazan sitios de terceros como fuente. Su contenido es responsabilidad de quienes los administran.</p>
<h2>Ley aplicable</h2><p>Estas condiciones se rigen por las leyes de Colombia.</p>` },
};
/** Con textos por completar, la página no va en el sitemap ni en buscadores. */
export const isPending = (slug: string) => PAGES[slug].html.includes("[COMPLETAR");
export const FOOTER: [string, [string, string][]][] = [
  ["El medio", [["Quién es Cami", "/quien-es-cami"], ["Equipo editorial", "/equipo-editorial"], ["Política editorial", "/politica-editorial"], ["Política de correcciones", "/politica-de-correcciones"]]],
  ["Participa", [["Envíale una nota a Cami", "/#enviar"], ["Contacto", "/contacto"], ["Pauta con nosotros", "/pauta"]]],
  ["Legal", [["Política de privacidad", "/privacidad"], ["Tratamiento de datos personales", "/tratamiento-de-datos"], ["Términos y condiciones", "/terminos"]]],
];
