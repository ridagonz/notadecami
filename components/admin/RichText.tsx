"use client";
import Image from "@tiptap/extension-image";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRef, useState } from "react";
import { uploadImage } from "./upload";

const TOOLS: [string, string, (e: Editor) => unknown, (e: Editor) => boolean][] = [
  ["Negrita", "N", (e) => e.chain().focus().toggleBold().run(), (e) => e.isActive("bold")],
  ["Cursiva", "C", (e) => e.chain().focus().toggleItalic().run(), (e) => e.isActive("italic")],
  ["Subtítulo", "Subtítulo", (e) => e.chain().focus().toggleHeading({ level: 2 }).run(), (e) => e.isActive("heading", { level: 2 })],
  ["Lista", "Lista", (e) => e.chain().focus().toggleBulletList().run(), (e) => e.isActive("bulletList")],
  ["Lista numerada", "1. 2. 3.", (e) => e.chain().focus().toggleOrderedList().run(), (e) => e.isActive("orderedList")],
  ["Cita", "Cita", (e) => e.chain().focus().toggleBlockquote().run(), (e) => e.isActive("blockquote")],
];

export function RichText({ initial, onChange, readOnly }: { initial: string; onChange: (html: string) => void; readOnly?: boolean }) {
  const file = useRef<HTMLInputElement>(null);
  const [link, setLink] = useState<string | null>(null);
  const [alt, setAlt] = useState<{ src: string; text: string } | null>(null);
  const [note, setNote] = useState("");
  const editor = useEditor({
    extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, link: { openOnClick: false, protocols: ["https", "http", "mailto"] } }), Image],
    content: initial, editable: !readOnly, immediatelyRender: false,
    editorProps: { attributes: { class: "prose", role: "textbox", "aria-multiline": "true", "aria-label": "Cuerpo de la noticia" } },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });
  const active = useEditorState({ editor, selector: ({ editor: e }) => (e ? TOOLS.map((t) => t[3](e)).concat(e.isActive("link")) : []) });
  if (!editor) return <div className="rich loading">Cargando editor…</div>;

  const applyLink = () => {
    const raw = (link ?? "").trim();
    const href = raw && !/^(https?:|mailto:)/i.test(raw) ? `https://${raw}` : raw;
    if (href) editor.chain().focus().extendMarkRange("link").setLink({ href }).run(); else editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLink(null);
  };
  const enter = (run: () => void) => (e: React.KeyboardEvent) => { if (e.key === "Enter") { e.preventDefault(); run(); } };
  const insert = () => { if (alt) editor.chain().focus().setImage({ src: alt.src, alt: alt.text }).run(); setAlt(null); };

  return (
    <div className="rich">
      {!readOnly && <div className="tools" role="toolbar" aria-label="Formato">
        {TOOLS.map(([name, face, run], i) => <button key={name} type="button" aria-label={name} title={name} aria-pressed={Boolean(active?.[i])} onClick={() => run(editor)}>{face}</button>)}
        <button type="button" aria-pressed={Boolean(active?.[TOOLS.length])} onClick={() => setLink(editor.getAttributes("link").href ?? "")}>Enlace</button>
        <button type="button" onClick={() => file.current?.click()}>Imagen</button>
        <button type="button" onClick={() => editor.chain().focus().undo().run()}>Deshacer</button>
        <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp,image/avif" onChange={async (e) => {
          const chosen = e.target.files?.[0]; e.target.value = "";
          if (!chosen) return;
          setNote("Subiendo imagen…");
          try { const t = await uploadImage(chosen); setAlt({ src: t.publicUrl, text: "" }); setNote(""); } catch (error) { setNote((error as Error).message); }
        }} />
      </div>}
      {link !== null && <div className="mini"><label>Enlace del texto seleccionado<input autoFocus value={link} placeholder="https://" onChange={(e) => setLink(e.target.value)} onKeyDown={enter(applyLink)} /></label><button type="button" className="btn" onClick={applyLink}>{link ? "Aplicar" : "Quitar"}</button></div>}
      {alt && <div className="mini"><label>Describe la imagen<input autoFocus value={alt.text} onChange={(e) => setAlt({ ...alt, text: e.target.value })} onKeyDown={enter(insert)} /></label><button type="button" className="btn" onClick={insert}>Insertar</button></div>}
      {note && <p role="status" className="hint">{note}</p>}
      <EditorContent editor={editor} />
    </div>
  );
}
