"use client";

import { useRef, useState } from "react";
import { App, Input, Modal } from "antd";
import { EditorContent, Node, mergeAttributes, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { uploadImage } from "@/services/admin";
import styles from "./websiteContent.module.css";

/** Highlighted box (<aside data-callout="info">) — "When to book a dermatologist…" on Admin p.38. */
const Callout = Node.create({
  name: "callout",
  group: "block",
  content: "paragraph+",
  defining: true,
  addAttributes: () => ({ variant: { default: "info", parseHTML: (el) => el.getAttribute("data-callout") || "info", renderHTML: (a) => ({ "data-callout": a.variant }) } }),
  parseHTML: () => [{ tag: "aside[data-callout]" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes(HTMLAttributes), 0],
  addCommands() {
    return { toggleCallout: () => ({ commands }) => commands.toggleWrap(this.name) };
  },
});

/**
 * Rich text editor for blog posts and legal documents (Admin p.38-39).
 * Toolbar: H2 · H3 · B · I · • List · 1. List · Quote · Link · Image · Callout.
 * The API sanitises the HTML again on save — only these elements survive.
 */
export default function RichTextEditor({ value, onChange, placeholder = "Start writing…", images = true, ariaLabel = "Content" }) {
  const { message } = App.useApp();
  const fileRef = useRef(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [href, setHref] = useState("");
  const [uploading, setUploading] = useState(false);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, link: { openOnClick: false, autolink: true, protocols: ["mailto", "tel"] } }),
      Image,
      Callout,
    ],
    content: value || "",
    editorProps: { attributes: { class: `${styles.prose} ${styles.editable}`, "aria-label": ariaLabel, "data-placeholder": placeholder } },
    onUpdate: ({ editor: e }) => onChange?.(e.isEmpty ? "" : e.getHTML()),
  });

  const active = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            link: e.isActive("link"),
            callout: e.isActive("callout"),
          }
        : {},
  });

  if (!editor) return <div className={styles.editorShell} aria-busy="true" />;

  const chain = () => editor.chain().focus();
  const tools = [
    { key: "h2", label: "H2", run: () => chain().toggleHeading({ level: 2 }).run() },
    { key: "h3", label: "H3", run: () => chain().toggleHeading({ level: 3 }).run() },
    { key: "bold", label: <b>B</b>, aria: "Bold", run: () => chain().toggleBold().run() },
    { key: "italic", label: <i>I</i>, aria: "Italic", run: () => chain().toggleItalic().run() },
    { key: "bullet", label: "• List", run: () => chain().toggleBulletList().run() },
    { key: "ordered", label: "1. List", run: () => chain().toggleOrderedList().run() },
    { key: "quote", label: "Quote", run: () => chain().toggleBlockquote().run() },
    {
      key: "link",
      label: "Link",
      run: () => {
        setHref(editor.getAttributes("link").href ?? "");
        setLinkOpen(true);
      },
    },
    ...(images ? [{ key: "image", label: uploading ? "Uploading…" : "Image" }] : []),
    { key: "callout", label: "Callout", run: () => chain().toggleCallout().run() },
  ];

  const saveLink = () => {
    const url = href.trim();
    if (!url) chain().extendMarkRange("link").unsetLink().run();
    else if (!/^(https?:\/\/|\/|mailto:|tel:)/.test(url)) return message.error("Use a full https:// link or a page path like /services");
    else chain().extendMarkRange("link").setLink({ href: url }).run();
    setLinkOpen(false);
  };

  const onImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadImage(file, "content_image");
      chain().setImage({ src: uploaded.url, alt: file.name.replace(/\.[^.]+$/, "") }).run();
    } catch (err) {
      message.error(err.details?.[0]?.message ?? err.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.editorShell}>
      <div className={styles.toolbar} role="toolbar" aria-label="Formatting">
        {tools.map((t) => (
          <button key={t.key} type="button" className={`${styles.tool} ${active?.[t.key] ? styles.toolOn : ""}`} aria-pressed={Boolean(active?.[t.key])} aria-label={t.aria} onMouseDown={(e) => e.preventDefault()} onClick={(e) => (t.run ? t.run() : e.currentTarget.parentElement.parentElement.querySelector("input[type=file]")?.click())} disabled={t.key === "image" && uploading}>
            {t.label}
          </button>
        ))}
      </div>
      <EditorContent editor={editor} />
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={onImage} />
      <Modal open={linkOpen} title="Link" okText="Save link" onOk={saveLink} onCancel={() => setLinkOpen(false)} destroyOnHidden>
        <Input autoFocus value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://… or /services" onPressEnter={saveLink} aria-label="Link address" />
        <p className={styles.hint}>Leave empty to remove the link.</p>
      </Modal>
    </div>
  );
}
