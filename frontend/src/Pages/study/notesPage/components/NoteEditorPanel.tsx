import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Markdown } from "@tiptap/markdown";
import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { common, createLowlight } from "lowlight";
import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

const lowlight = createLowlight(common);
type ViewMode = "raw" | "preview" | "split";
interface FileNode {
  id: string;
  name: string;
  type: 'folder' | 'note';
  parentId: string | null;
  content?: string;
}

interface NoteEditorPanelProps {
  activeNote?: FileNode;
  onUpdateContent?: (markdown: string) => void;
}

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
  activeNote,
  onUpdateContent,
}: NoteEditorPanelProps) {
  const { t } = useTranslation();
  const [viewMode, setViewMode] = useState<ViewMode>("split");
  const [rawMarkdown, setRawMarkdown] = useState(activeNote?.content || "");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight }),
      Markdown,
      Placeholder.configure({ placeholder: "Start writing…" }),
    ],
    content: rawMarkdown,
    contentType: "markdown",
    editable: false,
  });

  useEffect(() => {
    if (editor && activeNote) {
      const newContent = activeNote.content || "";
      setRawMarkdown(newContent);
    }
  }, [activeNote, editor]);

  useEffect(() => {
    if (editor && editor.getMarkdown() !== rawMarkdown) {
      editor.commands.setContent(rawMarkdown, { contentType: "markdown", emitUpdate: false });
    }
  }, [editor, rawMarkdown]);

  if (!editor) return null;
  if (!activeNote || activeNote.type === 'folder') {
    return (
      <div className="flex h-full items-center justify-center text-sm text-slate-500 font-mono">
        {t('notes.emptyPrompt', 'Select a note from the explorer to begin editing.')}
      </div>
    );
  }

  const updateMarkdown = (nextMarkdown: string, selectionStart?: number, selectionEnd?: number) => {
    setRawMarkdown(nextMarkdown);
    onUpdateContent?.(nextMarkdown);
    requestAnimationFrame(() => {
      if (selectionStart === undefined || selectionEnd === undefined || !textareaRef.current) return;
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(selectionStart, selectionEnd);
    });
  };

  const wrapSelection = (prefix: string, suffix = prefix) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { selectionStart, selectionEnd } = textarea;
    const selectedText = rawMarkdown.slice(selectionStart, selectionEnd);
    const nextMarkdown = `${rawMarkdown.slice(0, selectionStart)}${prefix}${selectedText}${suffix}${rawMarkdown.slice(selectionEnd)}`;
    updateMarkdown(nextMarkdown, selectionStart + prefix.length, selectionEnd + prefix.length);
  };

  const prefixSelectedLines = (prefix: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const { selectionStart, selectionEnd } = textarea;
    const lineStart = rawMarkdown.lastIndexOf("\n", selectionStart - 1) + 1;
    const selectedEnd = rawMarkdown.indexOf("\n", selectionEnd);
    const lineEnd = selectedEnd === -1 ? rawMarkdown.length : selectedEnd;
    const selectedLines = rawMarkdown.slice(lineStart, lineEnd);
    const prefixedLines = selectedLines.split("\n").map((line) => `${prefix}${line}`).join("\n");
    const nextMarkdown = `${rawMarkdown.slice(0, lineStart)}${prefixedLines}${rawMarkdown.slice(lineEnd)}`;
    updateMarkdown(nextMarkdown, selectionStart + prefix.length, selectionEnd + prefix.length);
  };

  const tools = [
    { label: "B", title: "Bold", run: () => wrapSelection("**"), cls: "font-bold" },
    { label: "I", title: "Italic", run: () => wrapSelection("*"), cls: "italic" },
    { label: "</>", title: "Inline code", run: () => wrapSelection("`"), cls: "font-mono text-xs" },
    { label: "\u201C", title: "Quote", run: () => prefixSelectedLines("> "), cls: "text-lg leading-none" },
    { label: "\u2022", title: "Bullet list", run: () => prefixSelectedLines("- "), cls: "" },
    { label: "{ }", title: "Code block", run: () => wrapSelection("```\n", "\n```"), cls: "font-mono text-xs" },
  ];

  return (
    <div className="note-editor flex h-full min-h-0 w-full flex-col gap-3">
      <style>{EDITOR_CSS}</style>

      <div className="flex shrink-0 items-center justify-between">
        <div>
          <h2 className="truncate text-base font-semibold text-white">{activeNote.name}</h2>
          <p className="mt-0.5 font-mono text-[11px] text-slate-500">
            {rawMarkdown.trim().split(/\s+/).filter(Boolean).length.toLocaleString()} {t('notes.words', 'words')} &nbsp;·&nbsp; Markdown
          </p>
        </div>

        <div className="flex items-center rounded-lg border border-slate-800 bg-[#0a0e17] p-0.5">
          {(["raw", "split", "preview"] as ViewMode[]).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded-md px-3 py-1 text-xs capitalize transition-colors cursor-pointer ${
                viewMode === mode
                  ? "bg-indigo-500/20 text-indigo-300 font-medium"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t(`notes.${mode}`, mode)}
            </button>
          ))}
        </div>
      </div>

      {viewMode !== "preview" && (
        <div className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-800 bg-[#0a0e17] px-2 py-1.5">
          {tools.map((tool) => (
            <button
              key={tool.title}
              title={tool.title}
              onMouseDown={(event) => event.preventDefault()}
              onClick={tool.run}
              className={`h-7 min-w-7 rounded px-2 text-sm text-slate-400 transition-colors hover:bg-slate-800 hover:text-white ${tool.cls}`}
            >
              {tool.label}
            </button>
          ))}
        </div>
      )}

      <div className="min-h-0 flex-1 flex gap-3 overflow-hidden">
        {(viewMode === "raw" || viewMode === "split") && (
          <div 
            className={`min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-800 bg-[#0d111d] p-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-none] ${viewMode === "split" ? "w-1/2" : "w-full"}`}
          >
            <div className="h-full w-full">
              <textarea
                ref={textareaRef}
                value={rawMarkdown}
                onChange={(event) => {
                  const nextMarkdown = event.target.value;
                  updateMarkdown(nextMarkdown);
                }}
                spellCheck="false"
                placeholder={t('notes.editor.placeholder', 'Start writing Markdown...')}
                className="h-full min-h-128 w-full resize-none overflow-y-auto bg-transparent font-mono text-sm leading-relaxed text-slate-300 outline-none placeholder:text-slate-600 [scrollbar-none] [&::-webkit-scrollbar]:hidden"
              />
            </div>
          </div>
        )}
        {(viewMode === "preview" || viewMode === "split") && (
          <div className={`note-preview min-h-0 flex-1 overflow-y-auto rounded-lg border border-slate-800 bg-[#080c14] p-5 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-none] ${viewMode === "split" ? "w-1/2" : "w-full"}`}>
            <div className="mx-auto max-w-3xl">
              <EditorContent editor={editor} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}