import katex from "katex";

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Renders question/option text safely with KaTeX support.
 * - Supports mixed plain prose + inline `$...$` / display `$$...$$` / `\(...\)` / `\[...\]` math.
 * - Preserves backwards compatibility with legacy pure-LaTeX strings (e.g. `\text{...}` or `\frac{...}`).
 */
export function renderMathHtml(rawText) {
  const text = String(rawText ?? "");
  if (!text.trim()) return { __html: "" };

  // Check for explicit math delimiters ($...$, $$...$$, \(...\), \[...\])
  const hasDelimiters =
    /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)/.test(text);

  if (hasDelimiters) {
    const tokenRegex =
      /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\$[^$\n]+?\$|\\\([\s\S]+?\\\))/g;
    let lastIndex = 0;
    let html = "";
    let match;

    while ((match = tokenRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        html += escapeHtml(text.slice(lastIndex, match.index)).replace(/\n/g, "<br/>");
      }

      const token = match[0];
      const isDisplay = token.startsWith("$$") || token.startsWith("\\[");
      const expr = token.startsWith("$$")
        ? token.slice(2, -2)
        : token.startsWith("\\[") || token.startsWith("\\(")
        ? token.slice(2, -2)
        : token.slice(1, -1);

      try {
        html += katex.renderToString(expr.trim(), {
          displayMode: isDisplay,
          throwOnError: false,
        });
      } catch {
        html += escapeHtml(token);
      }

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      html += escapeHtml(text.slice(lastIndex)).replace(/\n/g, "<br/>");
    }

    return { __html: html };
  }

  // Legacy pure-KaTeX mode (strings containing LaTeX commands like \text{}, \frac{}, \int, etc.)
  const looksLikeRawLatex =
    /\\(?:text|frac|sqrt|sum|int|lim|sin|cos|tan|log|ln|alpha|beta|gamma|omega|Omega|theta|pi|infty|cdot|times|pm|le|ge|neq|approx|vec|hat|bar|left|right|begin|end)\b/.test(
      text
    );

  if (looksLikeRawLatex) {
    try {
      return { __html: katex.renderToString(text, { throwOnError: false }) };
    } catch {
      return { __html: escapeHtml(text).replace(/\n/g, "<br/>") };
    }
  }

  // Clean plain text (no collapsed spaces!)
  return { __html: escapeHtml(text).replace(/\n/g, "<br/>") };
}
