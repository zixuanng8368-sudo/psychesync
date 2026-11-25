"use client";
import { EditorContent, JSONContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import RichTextMenuBar from "./rich-text-menu-bar";

type RichTextEditorProps = {
  initialContent?: JSONContent;
  onChange?: (content: JSONContent) => void;
  onBlur? : () => void;
  editable?: boolean
};

export default function RichTextEditor({
  initialContent,
  onChange,
  onBlur,
  editable = true
}: Readonly<RichTextEditorProps>) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4],
        },
        link: {
          HTMLAttributes: {
            class:
              "text-blue-600 underline hover:text-blue-800 font-medium cursor-pointer",
          },
        },
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
        defaultAlignment: "left",
      }),
      Placeholder.configure({
        placeholder: "Start writing your content here...",
      }),
    ],
    content: initialContent,
    immediatelyRender: false,
    autofocus: false,
    editorProps: {
      attributes: {
        class: [
          `prose dark:prose-invert max-w-none focus:outline-none min-h-[160px] ${editable ? "max-h-[600px] overflow-none overflow-y-scroll scrollbar-none p-4 text-black border" : ""}`,
          `prose-hr:border-t-2 prose-hr:border-black prose-hr:my-6`,
          `prose-bullets:text-black prose-counters:text-black`,
        ].join(" "),
      },
    },
    editable: editable,
    onUpdate: ({ editor }) => {
      onChange?.(editor.getJSON());
    },
    onMount: ({ editor }) => {
      onChange?.(editor.getJSON());
    },
    onBlur: () => {
      onBlur?.()
    }
  });

  if (!editor) {
    return null;
  }
  return (
    <div className="space-y-4">
      {editable && <RichTextMenuBar editor={editor} />}
      <EditorContent editor={editor} />
    </div>
  );
}
