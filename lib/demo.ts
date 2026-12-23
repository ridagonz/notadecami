import type { SceneName } from "./cards.ts";

/**
 * CONTENIDO DE DEMOSTRACIÓN. Se carga y se borra desde el inicio del panel.
 * Son guías genéricas a propósito: no describen hechos ocurridos ni mencionan personas reales.
 */
type Demo = { category: string; scene: SceneName; title: string; dek: string; department?: string; city?: string; featured?: true; breaking?: true; quote?: string };
export const DEMO: Demo[] = [
  { category: "Colombia", scene: "cable", title: "Vivir en la ladera: cómo el cable cambia la forma de moverse por la ciudad", dek: "Una guía para entender el transporte por cable y lo que significa para los barrios altos.", featured: true },
  { category: "Política", scene: "capitolio", title: "Así nace una ley: el camino completo, de la idea a la firma", dek: "Los debates, los tiempos y los puntos donde un proyecto se puede caer.", featured: true },
  { category: "Caribe", scene: "costa", title: "El mar que se come la playa: claves para entender la erosión costera", dek: "Qué la causa, cómo se mide y qué opciones tienen las comunidades.", department: "Bolívar", city: "Cartagena", featured: true },
  { category: "Economía", scene: "mercado", title: "Del campo a la plaza: qué hay detrás del precio de un tomate", dek: "Transporte, intermediarios y clima: cada paso suma en la cuenta final.", featured: true },
  { category: "Bogotá", scene: "teatro", title: "Detrás del telón: los oficios que nadie ve en una obra de teatro", dek: "Luces, vestuario y tramoya, explicados por función.", featured: true },
  { category: "Colombia", scene: "andes", title: "Cómo prepararse para la temporada de lluvias en zonas de montaña", dek: "Señales de alerta, números útiles y qué tener a mano en casa.", breaking: true, quote: "Aquí va la frase con la que Cami presenta la nota que eligió para hoy." },
  { category: "Política", scene: "capitolio", title: "Para qué sirve un concejo municipal y cómo asistir a una sesión", dek: "Lo que decide y cómo puede participar cualquier ciudadano.", breaking: true },
  { category: "Colombia", scene: "ciudad", title: "Qué revisar antes de firmar un contrato de arriendo", dek: "Los puntos que conviene leer dos veces." },
  { category: "Economía", scene: "ciudad", title: "Cuota fija o variable: cómo comparar dos créditos sin enredarse", dek: "La tasa no lo es todo." },
  { category: "Caribe", scene: "mercado", title: "Cómo se organiza una feria de barrio, de los permisos a la tarima", dek: "La lista de pasos para una junta comunal.", department: "Magdalena", city: "Santa Marta" },
  { category: "Internacional", scene: "mundo", title: "Qué hace un consulado y cuándo puede ayudar a un colombiano", dek: "Trámites, emergencias y límites de la asistencia." },
  { category: "Deportes", scene: "estadio", title: "Cómo se leen las estadísticas de un partido de fútbol", dek: "Posesión, remates y lo que esos números no cuentan." },
  { category: "Análisis", scene: "ciudad", title: "Cómo distinguir una opinión de una noticia", dek: "Pistas para leer con criterio antes de compartir." },
  { category: "Política", scene: "ciudad", title: "Derecho de petición: cómo escribirlo y en cuánto tiempo deben responder", dek: "Una plantilla sencilla y los pasos para radicarlo." },
  { category: "Caribe", scene: "costa", title: "Lo que hay que saber antes de visitar una ciénaga", dek: "Temporadas, guías locales y cuidados con las aves.", department: "Atlántico", city: "Barranquilla" },
  { category: "Economía", scene: "mercado", title: "Tres formas de armar un presupuesto familiar que sí se puede cumplir", dek: "Métodos simples para distintos tipos de ingreso." },
  { category: "Caribe", scene: "andes", title: "Senderos de montaña: cómo recorrerlos sin dañarlos", dek: "Recomendaciones para caminantes.", department: "Cesar", city: "Valledupar" },
  { category: "Internacional", scene: "mundo", title: "Husos horarios: por qué la misma noticia tiene dos fechas", dek: "Una explicación corta con ejemplos." },
  { category: "Resumen semanal", scene: "microfono", title: "Resumen de ejemplo: así se verán las notas de la semana", dek: "Una sola lectura para ponerse al día." },
  { category: "Deportes", scene: "estadio", title: "Primera carrera de 5 kilómetros: un plan de ocho semanas", dek: "Para quien empieza desde cero." },
  { category: "Bogotá", scene: "teatro", title: "Guía para ir por primera vez a un concierto de música sinfónica", dek: "Qué esperar y cuándo aplaudir." },
  { category: "Videos", scene: "microfono", title: "Cómo se graba un pódcast en casa con buen sonido", dek: "Lo básico: cuarto, micrófono y edición." },
];
export const DEMO_BODY = `<p>Este es un texto de demostración. Muestra cómo se leerá una noticia publicada en La Nota de Cami: el tamaño de la letra, el ancho de la columna y el espacio entre párrafos.</p>
<p>El contenido real se escribe en el panel, en el campo Cuerpo. Allí se agregan enlaces, listas, citas, subtítulos e imágenes sin tocar el código.</p>
<h2>Así se ve un subtítulo</h2>
<p>Los subtítulos ordenan las notas largas y ayudan a encontrar rápido la parte que interesa. Conviene que digan algo concreto y no solo "Contexto" o "Detalles".</p>
<ul><li>Una lista sirve para pasos, requisitos o puntos clave.</li><li>Cada punto debe entenderse sin leer los demás.</li></ul>
<blockquote><p>Una cita destacada se ve de esta forma.</p></blockquote>
<p>Al final de la nota aparecen las fuentes consultadas, las etiquetas y otras noticias relacionadas.</p>`;
