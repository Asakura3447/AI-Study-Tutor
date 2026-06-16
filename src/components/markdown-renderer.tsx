"use client";

import React from "react";
import katex from "katex";

interface MarkdownRendererProps {
  content: string;
}

/**
 * Renders a KaTeX math string to an HTML string.
 * Returns a fallback <code> snippet on parse error.
 */
function renderKatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
    });
  } catch {
    // Fallback: show raw LaTeX in a styled code span
    return `<code class="text-rose-400 font-mono text-sm bg-slate-950 px-1 rounded border border-slate-800">${tex}</code>`;
  }
}

/**
 * Process a plain-text line for inline formatting:
 * bold, inline code, inline math ($...$), block math ($$...$$).
 * HTML entities are escaped first to prevent XSS.
 * NOTE: We do NOT escape inside KaTeX-generated HTML.
 */
function formatInline(rawText: string): string {
  // Split on $$ and $ delimiters while preserving them.
  // Strategy: tokenise the string into segments: math blocks vs. plain text.

  // First, handle $$...$$ (display math) using a split approach
  // Then handle $...$ (inline math) on remaining text.
  // Then apply bold and code formatting to plain-text segments only.

  // Tokenise by $$...$$  and  $...$
  // We do this by iterating the string manually to respect nesting.

  type Token =
    | { kind: "text"; value: string }
    | { kind: "block-math"; value: string }
    | { kind: "inline-math"; value: string };

  const tokens: Token[] = [];
  let i = 0;
  const s = rawText;

  while (i < s.length) {
    // Block math: $$...$$
    if (s[i] === "$" && s[i + 1] === "$") {
      const start = i + 2;
      const end = s.indexOf("$$", start);
      if (end !== -1) {
        tokens.push({ kind: "block-math", value: s.slice(start, end) });
        i = end + 2;
        continue;
      }
    }
    // Inline math: $...$  (single $, not followed by space, not at end)
    if (
      s[i] === "$" &&
      s[i + 1] !== "$" &&
      s[i + 1] !== " " &&
      i + 1 < s.length
    ) {
      const start = i + 1;
      // Find closing $ that isn't preceded by a backslash
      let end = -1;
      for (let j = start; j < s.length; j++) {
        if (s[j] === "$" && s[j - 1] !== "\\") {
          end = j;
          break;
        }
      }
      if (end !== -1 && end > start) {
        tokens.push({ kind: "inline-math", value: s.slice(start, end) });
        i = end + 1;
        continue;
      }
    }
    // Plain text: accumulate into last text token
    if (tokens.length > 0 && tokens[tokens.length - 1].kind === "text") {
      (tokens[tokens.length - 1] as { kind: "text"; value: string }).value += s[i];
    } else {
      tokens.push({ kind: "text", value: s[i] });
    }
    i++;
  }

  // Render each token
  return tokens
    .map((token) => {
      if (token.kind === "block-math") {
        // Wrap rendered KaTeX in a centred display block
        return `<span class="block my-4 overflow-x-auto text-center">${renderKatex(token.value, true)}</span>`;
      }
      if (token.kind === "inline-math") {
        return renderKatex(token.value, false);
      }
      // Plain text: escape HTML, then apply bold & inline code
      let html = token.value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

      // Bold **text**
      html = html.replace(
        /\*\*(.*?)\*\*/g,
        '<strong class="font-bold text-white">$1</strong>'
      );
      // Inline code `code`
      html = html.replace(
        /`(.*?)`/g,
        '<code class="bg-slate-950 text-rose-400 px-1.5 py-0.5 rounded font-mono text-sm border border-slate-800">$1</code>'
      );
      return html;
    })
    .join("");
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  if (!content) return null;

  const lines = content.split("\n");
  const renderedElements: React.ReactNode[] = [];
  let currentList: { type: "ul" | "ol"; items: string[] } | null = null;
  let inCodeBlock = false;
  let codeBlockLines: string[] = [];

  // Check if a line is a standalone $$...$$ block (entire line is one block-math)
  function isBlockMathLine(line: string): boolean {
    const t = line.trim();
    return t === "$$" || (t.startsWith("$$") && t.endsWith("$$") && t.length > 4);
  }

  const flushList = (key: number): React.ReactNode => {
    if (!currentList) return null;
    const listKey = `list-${key}`;
    const el =
      currentList.type === "ul" ? (
        <ul key={listKey} className="list-disc pl-6 my-3 space-y-1 text-slate-300">
          {currentList.items.map((item, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
          ))}
        </ul>
      ) : (
        <ol key={listKey} className="list-decimal pl-6 my-3 space-y-1 text-slate-300">
          {currentList.items.map((item, idx) => (
            <li key={idx} dangerouslySetInnerHTML={{ __html: formatInline(item) }} />
          ))}
        </ol>
      );
    currentList = null;
    return el;
  };

  // We need to handle multi-line block math: lines between $$ ... $$
  let inBlockMath = false;
  let blockMathLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    // ── Multi-line block math: opening $$ ──────────────────────────────
    if (!inCodeBlock && !inBlockMath && trimmed === "$$") {
      inBlockMath = true;
      blockMathLines = [];
      continue;
    }
    // ── Multi-line block math: closing $$ ──────────────────────────────
    if (inBlockMath) {
      if (trimmed === "$$") {
        const tex = blockMathLines.join("\n");
        renderedElements.push(
          <div
            key={`bmath-${i}`}
            className="my-5 overflow-x-auto text-center py-3 px-4 bg-slate-950/40 rounded-xl border border-slate-800"
            dangerouslySetInnerHTML={{ __html: renderKatex(tex, true) }}
          />
        );
        inBlockMath = false;
        blockMathLines = [];
      } else {
        blockMathLines.push(line);
      }
      continue;
    }

    // ── Fenced code blocks ─────────────────────────────────────────────
    if (trimmed.startsWith("```")) {
      if (inCodeBlock) {
        const codeText = codeBlockLines.join("\n");
        renderedElements.push(
          <pre
            key={`code-${i}`}
            className="bg-slate-950 border border-slate-800 text-emerald-400 p-4 rounded-xl font-mono text-sm overflow-x-auto my-4 shadow-inner"
          >
            <code className="block">{codeText}</code>
          </pre>
        );
        codeBlockLines = [];
        inCodeBlock = false;
      } else {
        inCodeBlock = true;
      }
      continue;
    }

    if (inCodeBlock) {
      codeBlockLines.push(line);
      continue;
    }

    // ── Single-line $$...$$ block math ─────────────────────────────────
    if (isBlockMathLine(trimmed) && trimmed.length > 4) {
      const tex = trimmed.slice(2, -2).trim();
      const el = flushList(i);
      if (el) renderedElements.push(el);
      renderedElements.push(
        <div
          key={`sbmath-${i}`}
          className="my-5 overflow-x-auto text-center py-3 px-4 bg-slate-950/40 rounded-xl border border-slate-800"
          dangerouslySetInnerHTML={{ __html: renderKatex(tex, true) }}
        />
      );
      continue;
    }

    // ── Flush list if next line is not a list item ─────────────────────
    const isUlItem = trimmed.startsWith("- ") || trimmed.startsWith("* ");
    const isOlItem = /^\d+\.\s/.test(trimmed);
    if (!isUlItem && !isOlItem && currentList) {
      const el = flushList(i);
      if (el) renderedElements.push(el);
    }

    // ── Headings ────────────────────────────────────────────────────────
    if (trimmed.startsWith("#### ")) {
      renderedElements.push(
        <h4
          key={i}
          className="text-base font-semibold text-teal-300 mt-5 mb-2"
          dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(5)) }}
        />
      );
    } else if (trimmed.startsWith("### ")) {
      renderedElements.push(
        <h3
          key={i}
          className="text-lg font-bold text-teal-400 mt-6 mb-3 border-b border-slate-800 pb-1"
          dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(4)) }}
        />
      );
    } else if (trimmed.startsWith("## ")) {
      renderedElements.push(
        <h2
          key={i}
          className="text-xl font-extrabold text-teal-400 mt-8 mb-4 border-b border-slate-700 pb-2"
          dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(3)) }}
        />
      );
    } else if (trimmed.startsWith("# ")) {
      renderedElements.push(
        <h1
          key={i}
          className="text-2xl font-black text-white mt-10 mb-5"
          dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(2)) }}
        />
      );
    }
    // ── List items ──────────────────────────────────────────────────────
    else if (isUlItem) {
      const contentStr = trimmed.slice(2);
      if (!currentList) {
        currentList = { type: "ul", items: [contentStr] };
      } else if (currentList.type === "ul") {
        currentList.items.push(contentStr);
      } else {
        const el = flushList(i);
        if (el) renderedElements.push(el);
        currentList = { type: "ul", items: [contentStr] };
      }
    } else if (isOlItem) {
      const contentStr = trimmed.replace(/^\d+\.\s/, "");
      if (!currentList) {
        currentList = { type: "ol", items: [contentStr] };
      } else if (currentList.type === "ol") {
        currentList.items.push(contentStr);
      } else {
        const el = flushList(i);
        if (el) renderedElements.push(el);
        currentList = { type: "ol", items: [contentStr] };
      }
    }
    // ── Blockquote ──────────────────────────────────────────────────────
    else if (trimmed.startsWith("> ")) {
      renderedElements.push(
        <blockquote
          key={i}
          className="border-l-4 border-teal-500 pl-4 py-1 my-3 bg-slate-900/50 rounded-r text-slate-400 italic"
          dangerouslySetInnerHTML={{ __html: formatInline(trimmed.slice(2)) }}
        />
      );
    }
    // ── Empty line ──────────────────────────────────────────────────────
    else if (trimmed === "") {
      continue;
    }
    // ── Regular paragraph ───────────────────────────────────────────────
    else {
      renderedElements.push(
        <p
          key={i}
          className="text-slate-300 leading-relaxed my-3"
          dangerouslySetInnerHTML={{ __html: formatInline(line) }}
        />
      );
    }
  }

  // Flush any remaining list
  if (currentList) {
    const el = flushList(lines.length);
    if (el) renderedElements.push(el);
  }

  return <div className="markdown-body space-y-2">{renderedElements}</div>;
}
