import sanitizeHtml from "sanitize-html";

/** Limpia el cuerpo de la noticia. Las imágenes solo pueden venir de nuestro almacenamiento. */
export function cleanBody(html: string, mediaBase: string): string {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "strong", "em", "u", "s", "a", "ul", "ol", "li", "blockquote", "br", "hr", "img"],
    allowedAttributes: { a: ["href", "target", "rel"], img: ["src", "alt"] },
    allowedSchemes: ["https", "http", "mailto"],
    allowProtocolRelative: false,
    transformTags: { a: (tagName, attribs) => ({ tagName, attribs: { href: attribs.href ?? "", target: "_blank", rel: "noopener" } }) },
    exclusiveFilter: (frame) => frame.tag === "img" && !frame.attribs.src?.startsWith(mediaBase),
  }).trim();
}
export const isEmptyBody = (html: string) => !/<img/.test(html) && !html.replace(/<[^>]+>|&nbsp;|\s/g, "");
