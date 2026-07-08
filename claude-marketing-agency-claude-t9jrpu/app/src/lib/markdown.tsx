// A tiny, safe Markdown renderer.
//
// It builds React elements directly (never HTML strings, never
// dangerouslySetInnerHTML), so model-generated report content cannot inject
// markup — this is the fix for the XSS vector in the old vanilla dashboard.
//
// Supported: headings, unordered/ordered lists, fenced code blocks,
// blockquotes, horizontal rules, paragraphs, and inline **bold**, *italic*,
// `code`, and [links](url). Anything unrecognized renders as plain text.

import { Fragment } from "react";
import type { ReactNode } from "react";

let keySeq = 0;
const nextKey = () => `md-${keySeq++}`;

// ---- Inline parsing ----
function renderInline(text: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  // Order matters; each pattern captures a delimiter run.
  const pattern =
    /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const tok = m[0];
    if (
      (tok.startsWith("**") && tok.endsWith("**")) ||
      (tok.startsWith("__") && tok.endsWith("__"))
    ) {
      nodes.push(<strong key={nextKey()}>{tok.slice(2, -2)}</strong>);
    } else if (tok.startsWith("`") && tok.endsWith("`")) {
      nodes.push(<code key={nextKey()}>{tok.slice(1, -1)}</code>);
    } else if (tok.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      if (linkMatch) {
        const url = linkMatch[2];
        const safe = /^(https?:|mailto:)/i.test(url) ? url : "#";
        nodes.push(
          <a key={nextKey()} href={safe} target="_blank" rel="noreferrer">
            {linkMatch[1]}
          </a>,
        );
      } else {
        nodes.push(tok);
      }
    } else if (
      (tok.startsWith("*") && tok.endsWith("*")) ||
      (tok.startsWith("_") && tok.endsWith("_"))
    ) {
      nodes.push(<em key={nextKey()}>{tok.slice(1, -1)}</em>);
    } else {
      nodes.push(tok);
    }
    last = m.index + tok.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

// ---- Block parsing ----
export function renderMarkdown(source: string): ReactNode {
  const lines = source.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];

  let i = 0;
  let paragraph: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push(
        <p key={nextKey()}>{renderInline(paragraph.join(" "))}</p>,
      );
      paragraph = [];
    }
  };

  while (i < lines.length) {
    const line = lines[i];

    // Fenced code block
    const fence = /^```(.*)$/.exec(line.trim());
    if (fence) {
      flushParagraph();
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        code.push(lines[i]);
        i++;
      }
      i++; // consume closing fence
      blocks.push(
        <pre key={nextKey()} className="md-code">
          <code>{code.join("\n")}</code>
        </pre>,
      );
      continue;
    }

    // Blank line
    if (line.trim() === "") {
      flushParagraph();
      i++;
      continue;
    }

    // Horizontal rule
    if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
      flushParagraph();
      blocks.push(<hr key={nextKey()} className="md-hr" />);
      i++;
      continue;
    }

    // Heading
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flushParagraph();
      const level = heading[1].length;
      const content = renderInline(heading[2].trim());
      const Tag = (`h${Math.min(level, 6)}` as unknown) as
        | "h1"
        | "h2"
        | "h3"
        | "h4"
        | "h5"
        | "h6";
      blocks.push(
        <Tag key={nextKey()} className={`md-h md-h${level}`}>
          {content}
        </Tag>,
      );
      i++;
      continue;
    }

    // Blockquote
    if (/^\s*>\s?/.test(line)) {
      flushParagraph();
      const quote: string[] = [];
      while (i < lines.length && /^\s*>\s?/.test(lines[i])) {
        quote.push(lines[i].replace(/^\s*>\s?/, ""));
        i++;
      }
      blocks.push(
        <blockquote key={nextKey()} className="md-quote">
          {renderInline(quote.join(" "))}
        </blockquote>,
      );
      continue;
    }

    // Unordered list
    if (/^\s*[-*+]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*[-*+]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={nextKey()} className="md-ul">
          {items.map((it) => (
            <li key={nextKey()}>{renderInline(it)}</li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered list
    if (/^\s*\d+[.)]\s+/.test(line)) {
      flushParagraph();
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^\s*\d+[.)]\s+/, ""));
        i++;
      }
      blocks.push(
        <ol key={nextKey()} className="md-ol">
          {items.map((it) => (
            <li key={nextKey()}>{renderInline(it)}</li>
          ))}
        </ol>,
      );
      continue;
    }

    // GFM pipe table: a header row followed by a separator row of dashes.
    // Enterprise reports lean on these for metrics; render as a real table.
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?\s*$/.test(lines[i + 1])
    ) {
      flushParagraph();
      const splitRow = (l: string): string[] =>
        l.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
      const headers = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((sep) => {
        const l = sep.startsWith(":");
        const r = sep.endsWith(":");
        return l && r ? "center" : r ? "right" : l ? "left" : "";
      });
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
        rows.push(splitRow(lines[i]));
        i++;
      }
      const alignOf = (c: number) =>
        (aligns[c] || undefined) as "left" | "right" | "center" | undefined;
      blocks.push(
        <div key={nextKey()} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                {headers.map((h, c) => (
                  <th key={nextKey()} style={{ textAlign: alignOf(c) }}>
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={nextKey()}>
                  {headers.map((_, c) => (
                    <td key={nextKey()} style={{ textAlign: alignOf(c) }}>
                      {renderInline(r[c] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
      continue;
    }

    // Otherwise accumulate into a paragraph
    paragraph.push(line.trim());
    i++;
  }
  flushParagraph();

  return <Fragment>{blocks}</Fragment>;
}
