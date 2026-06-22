import { useState } from "react";
import { Check, Copy, ChevronDown, ChevronUp } from "lucide-react";

function highlightLine(line: string) {
  // Highlight {VARIABLE} tokens in amber, comments after // in faint
  const parts: Array<{ t: string; k?: "var" | "comment" | "str" }> = [];
  let rest = line;
  // Pull out a // comment if present
  const commentIdx = rest.indexOf("//");
  let comment = "";
  if (commentIdx >= 0 && !rest.slice(0, commentIdx).match(/["']/)) {
    comment = rest.slice(commentIdx);
    rest = rest.slice(0, commentIdx);
  }
  const re = /\{[A-Z0-9_]+\}/g;
  let i = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(rest))) {
    if (m.index > i) parts.push({ t: rest.slice(i, m.index) });
    parts.push({ t: m[0], k: "var" });
    i = m.index + m[0].length;
  }
  if (i < rest.length) parts.push({ t: rest.slice(i) });
  if (comment) parts.push({ t: comment, k: "comment" });
  return parts;
}

export function PromptBlock({
  code,
  accentColor,
  collapsible = true,
}: {
  code: string;
  accentColor: string;
  collapsible?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const lines = code.split("\n");
  const showAll = !collapsible || expanded || lines.length <= 22;
  const visible = showAll ? lines : lines.slice(0, 20);

  const copy = async () => {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      className="relative my-6 overflow-hidden rounded-xl border border-border bg-[var(--color-code-bg)]"
      style={{ boxShadow: `inset 0 2px 0 0 ${accentColor}` }}
    >
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-2">
        <div className="flex items-center gap-2 text-xs text-[var(--color-text-faint)]">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ background: accentColor }}
          />
          <span className="font-mono uppercase tracking-wider">prompt.txt</span>
        </div>
        <button
          onClick={copy}
          className="inline-flex items-center gap-1.5 rounded-md border border-border/70 bg-surface px-2.5 py-1 text-xs text-foreground transition-colors hover:border-[var(--color-border)] hover:bg-[var(--color-surface-2)]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5" style={{ color: accentColor }} /> Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="overflow-x-auto px-0 py-4 font-mono text-[13px] leading-[1.65]">
        {visible.map((line, idx) => (
          <div key={idx} className="grid grid-cols-[48px_1fr] hover:bg-white/[0.015]">
            <span className="select-none pr-3 text-right text-[var(--color-text-faint)]">
              {idx + 1}
            </span>
            <code className="whitespace-pre pr-4 text-foreground/90">
              {highlightLine(line).map((p, j) =>
                p.k === "var" ? (
                  <span key={j} style={{ color: "#F59E0B" }} className="font-semibold">
                    {p.t}
                  </span>
                ) : p.k === "comment" ? (
                  <span key={j} className="text-[var(--color-text-faint)] italic">
                    {p.t}
                  </span>
                ) : (
                  <span key={j}>{p.t}</span>
                ),
              )}
            </code>
          </div>
        ))}
      </pre>
      {collapsible && lines.length > 22 && (
        <button
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-center gap-1.5 border-t border-border/60 bg-surface/40 py-2 text-xs text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-foreground"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" /> Collapse
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" /> Show {lines.length - 20} more lines
            </>
          )}
        </button>
      )}
    </div>
  );
}