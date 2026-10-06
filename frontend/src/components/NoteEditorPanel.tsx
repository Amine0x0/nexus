import { useEditor, useEditorState, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import { useState } from "react";

const lowlight = createLowlight(common);

export type AiAction = "summarize" | "flashcards" | "explain" | "rewrite";
type ViewMode = "edit" | "preview" | "split";

interface NoteEditorPanelProps {
  title?: string;
  initialContent?: string; // markdown
  onContentChange?: (markdown: string) => void;
  onAiAction?: (action: AiAction, selectedText: string) => void;
}
const DEFAULT_CONTENT = `# Welcome to Nexus Notes

*This interactive guide will help you explore the markdown editing and preview capabilities.*

## Quick Formatting Guide

You can format your notes easily using the toolbar or standard markdown syntax:

- **Bold text** using double asterisks or the **B** button.
- *Italic text* using single asterisks or the **I** button.
- \`inline code\` for variables or commands.

> **Note:** Blockquotes are great for highlighting important takeaways, warnings, or definitions during your study sessions.

## Code Blocks & Syntax Highlighting

Here is how code snippets look with lowlight syntax highlighting enabled:

\`\`\`typescript
interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: Date;
}

function saveNote(note: Note): void {
  console.log(\`Saving note: \${note.title}\`);
}
\`\`\`

Try switching between **Edit**, **Split**, and **Preview** modes using the toggle in the top right corner!`;

const AI_ACTIONS: { id: AiAction; label: string }[] = [
  { id: "summarize", label: "Summarize" },
  { id: "flashcards", label: "Generate Flashcards" },
  { id: "explain", label: "Explain Code" },
  { id: "rewrite", label: "Rewrite Clearer" },
];

const EDITOR_CSS = `
.note-editor .tiptap { outline: none; min-height: 100%; color: #94a3b8; font-size: 15px; line-height: 1.75; }
.note-editor .tiptap > * + * { margin-top: .9em; }
.note-editor .tiptap h1, .note-editor .tiptap h2, .note-editor .tiptap h3 { color: #fff; font-weight: 700; letter-spacing: -0.01em; }
.note-editor .tiptap h1 { font-size: 1.9rem; }
.note-editor .tiptap h2 { font-size: 1.5rem; }
.note-editor .tiptap h3 { font-size: 1.3rem; }
.note-editor .tiptap strong { color: #fff; }
.note-editor .tiptap blockquote { border-left: 2px solid #818cf8; background: rgba(99,102,241,.1); border-radius: 8px; padding: .75rem 1rem; color: #cbd5e1; }
.note-editor .tiptap ul { list-style: disc; padding-left: 1.5rem; }
.note-editor .tiptap ol { list-style: decimal; padding-left: 1.5rem; }
.note-editor .tiptap code { background: #1e293b; color: #a5b4fc; padding: 1px 5px; border-radius: 4px; font-size: .85em; }
.note-editor .tiptap pre { background: #0a0e17; border: 1px solid #1e293b; border-radius: 8px; padding: .9rem 1rem; overflow-x: auto; font-size: 13px; line-height: 1.6; }
.note-editor .tiptap pre code { background: none; color: #cbd5e1; padding: 0; }
.note-editor .tiptap p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: #475569; float: left; height: 0; pointer-events: none; }
.note-editor .hljs-keyword, .note-editor .hljs-built_in { color: #c084fc; }
.note-editor .hljs-string { color: #86efac; }
.note-editor .hljs-title, .note-editor .hljs-function { color: #7dd3fc; }
.note-editor .hljs-type, .note-editor .hljs-attr { color: #fcd34d; }
.note-editor .hljs-comment { color: #64748b; font-style: italic; }
.note-editor .hljs-number, .note-editor .hljs-literal { color: #fda4af; }
`;

export default function NoteEditorPanel({
  title = "Raft Consensus Protocol & Fault Tolerance Analysis.md",
  initialContent = DEFAULT_CONTENT,
  onContentChange,
  onAiAction,
}: NoteEditorPanelProps) {
  const [viewMode, setViewMode] = useState<ViewMode>("edit");
  const [markdownContent, setMarkdownContent] = useState<string>(initialContent);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }), // replaced by lowlight version
      CodeBlockLowlight.configure({ lowlight }),
      Markdown,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: initialContent,
    contentType: "markdown",
    onUpdate: ({ editor }) => {
      const md = editor.getMarkdown();
      setMarkdownContent(md);
      onContentChange?.(md);
    },
  });

  const ui = useEditorState({
    editor,
    selector: ({ editor }) => {
      if (!editor) return null;
      const { from, to, empty } = editor.state.selection;
      const text = empty ? "" : editor.state.doc.textBetween(from, to, " ");
      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        code: editor.isActive("code"),
        quote: editor.isActive("blockquote"),
        list: editor.isActive("bulletList"),
        codeBlock: editor.isActive("codeBlock"),
        selectedText: text,
        selectedWords: text.trim() ? text.trim().split(/\s+/).length : 0,
        words: editor.state.doc.textContent.trim().split(/\s+/).filter(Boolean).length,
      };
    },
  });

  if (!editor || !ui) return null;

  const tools = [
    { label: "B", title: "Bold", active: ui.bold, run: () => editor.chain().focus().toggleBold().run(), cls: "font-bold" },
    { label: "I", title: "Italic", active: ui.italic, run: () => editor.chain().focus().toggleItalic().run(), cls: "italic" },
    { label: "</>", title: "Inline code", active: ui.code, run: () => editor.chain().focus().toggleCode().run(), cls: "font-mono text-xs" },
    { label: "\u201C", title: "Quote", active: ui.quote, run: () => editor.chain().focus().toggleBlockquote().run(), cls: "text-lg leading-none" },
    { label: "\u2022", title: "Bullet list", active: ui.list, run: () => editor.chain().focus().toggleBulletList().run(), cls: "" },
    { label: "{ }", title: "Code block", active: ui.codeBlock, run: () => editor.chain().focus().toggleCodeBlock().run(), cls: "font-mono text-xs" },
  ];

  return (
    <div className="note-editor flex h-full min-h-0 w-full flex-col gap-3">
      <style>{EDITOR_CSS}</style>

      {/* Header & View Mode Switcher */}
      <div className="flex shrink-0 items-center justify-between">
        <div>
          <h2 className="truncate text-base font-semibold text-white">{title}</h2>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
            {ui.words.toLocaleString()} words &nbsp;·&nbsp; Markdown
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-[#0a0e17] p-0.5">
          {(["edit", "split", "preview"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded-md px-3 py-1 text-xs capitalize transition-colors ${
                viewMode === mode
                  ? "bg-indigo-500/20 text-indigo-300 font-medium"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
      </div>

      {/* Formatting Toolbar (Hidden in pure Preview mode) */}
      {viewMode !== "preview" && (
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-800 bg-[#0a0e17] px-2 py-1.5">
          {tools.map((t) => (
            <button
              key={t.title}
              title={t.title}
              onMouseDown={(e) => e.preventDefault()}
              onClick={t.run}
              className={`h-7 min-w-7 rounded px-2 text-sm transition-colors hover:bg-slate-800 hover:text-white ${t.cls} ${
                t.active ? "bg-indigo-500/20 text-indigo-300" : "text-slate-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {ui.selectedWords > 0 && viewMode !== "preview" && (
        <div className="flex shrink-0 flex-wrap items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0e1320] p-1.5">
          <span className="px-2 font-mono text-[11px] text-slate-500">Selection ({ui.selectedWords}w)</span>
          {AI_ACTIONS.map((a) => (
            <button
              key={a.id}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onAiAction?.(a.id, ui.selectedText)}
              className="rounded-md border border-slate-700/60 bg-slate-800/50 px-2.5 py-1 text-xs text-slate-200 transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/10"
            >
              {a.label}
            </button>
          ))}
        </div>
      )}

      {/* Main Content Area (Edit / Split / Preview) */}
      <div className="min-h-0 flex-1 flex gap-3 overflow-hidden">
      {(viewMode === "edit" || viewMode === "split") && (
                <div 
                  spellCheck="false"
                  className={`min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-800 bg-[#0d111d] p-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${viewMode === "split" ? "w-1/2" : "w-full"}`}
                >
                  <div className="mx-auto max-w-3xl">
                    <EditorContent editor={editor} />
                  </div>
                </div>
              )}
        {(viewMode === "preview" || viewMode === "split") && (
          <div className={`min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-800 bg-[#080c14] p-5 font-mono text-xs text-slate-300 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] ${viewMode === "split" ? "w-1/2" : "w-full"}`}>
            <div className="mx-auto max-w-3xl">
              <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500 font-semibold">Raw Markdown Output</div>
              <pre className="whitespace-pre-wrap break-words">{markdownContent}</pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}