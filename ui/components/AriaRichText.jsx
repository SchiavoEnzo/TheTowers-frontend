import Button from './Button.jsx';
import React from 'react';
import { Mark, mergeAttributes } from '@tiptap/core';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { fromRichDoc, toRichDoc } from './aria.js';

const Reference = Mark.create({ name: 'ariaReference', addAttributes: () => ({ entityId: { default: null } }),
  parseHTML: () => [{ tag: 'span[data-aria-entity]' }], renderHTML: ({ HTMLAttributes }) => ['span', mergeAttributes({ 'data-aria-entity': HTMLAttributes.entityId }, {}), 0] });
export default function AriaRichText({ value, onChange, entities }) {
  const editor = useEditor({ immediatelyRender: false,
    extensions: [StarterKit.configure({ heading: false, blockquote: false, codeBlock: false, horizontalRule: false, bulletList: false, orderedList: false, listItem: false, link: false }), Reference],
    content: toRichDoc(value), editorProps: { attributes: { 'aria-label': 'Texto formatado do bloco', role: 'textbox', 'aria-multiline': 'true' } },
    onUpdate: ({ editor }) => onChange(fromRichDoc(editor.getJSON())) });
  if (!editor) return <p>Preparando editor…</p>;
  return <div className="aria-rich-editor"><div className="aria-toolbar" role="group" aria-label="Formatação de texto">
    {[['bold', 'Negrito', 'toggleBold'], ['italic', 'Itálico', 'toggleItalic'], ['underline', 'Sublinhado', 'toggleUnderline'], ['strike', 'Tachado', 'toggleStrike'], ['code', 'Código', 'toggleCode']].map(([mark, label, command]) => <Button type="button" key={mark} aria-pressed={editor.isActive(mark)} onClick={() => editor.chain().focus()[command]().run()}>{label}</Button>)}
    <label>Referenciar seleção<select defaultValue="" onChange={(event) => { if (event.target.value) editor.chain().focus().setMark('ariaReference', { entityId: event.target.value }).run(); event.target.value = ''; }}><option value="">Escolha uma entidade</option>{entities.map((e) => <option value={e._id} key={e._id}>{e.data.title}</option>)}</select></label>
    <Button type="button" onClick={() => editor.chain().focus().unsetMark('ariaReference').run()}>Remover referência</Button>
  </div><EditorContent editor={editor} /></div>;
}
