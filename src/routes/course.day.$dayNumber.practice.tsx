import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Save, Sparkles, FileCode2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SiteHeader } from "@/components/SiteHeader";
import { getDay } from "@/lib/curriculum";
import { useProgress } from "@/lib/progress-store";

export const Route = createFileRoute("/course/day/$dayNumber/practice")({
  parseParams: (p) => ({ dayNumber: Number(p.dayNumber) }),
  stringifyParams: (p) => ({ dayNumber: String(p.dayNumber) }),
  loader: ({ params }) => {
    const day = getDay(params.dayNumber);
    if (!day) throw notFound();
    return { day };
  },
  head: ({ loaderData }) => ({
    meta: [
      {
        title: `Practice — Day ${loaderData?.day.dayNumber}: ${loaderData?.day.theme}`,
      },
    ],
  }),
  component: PracticePage,
});

function PracticePage() {
  const { day } = Route.useLoaderData();
  const [code, setCode] = useState("");
  const savePrompt = useProgress((s) => s.savePrompt);

  const variables = useMemo(() => {
    const found = new Set<string>();
    const re = /\{([A-Z0-9_]+)\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(code))) found.add(m[1]);
    return [...found];
  }, [code]);

  const charCount = code.length;
  const tokenEstimate = Math.ceil(charCount / 4);

  const loadTemplate = () => {
    setCode(day.prompts[0].promptText);
    toast.success(`Loaded template: ${day.prompts[0].title}`);
  };

  const handleSave = () => {
    if (!code.trim()) {
      toast.error("Write something first");
      return;
    }
    savePrompt({
      dayNumber: day.dayNumber,
      title: `Day ${day.dayNumber} practice — ${new Date().toLocaleString()}`,
      content: code,
    });
    toast.success("Saved to your prompt library");
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          to="/course/day/$dayNumber"
          params={{ dayNumber: String(day.dayNumber) }}
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Day {day.dayNumber}
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider"
              style={{
                background: `color-mix(in oklab, ${day.accentColor} 20%, transparent)`,
                color: day.accentColor,
              }}
            >
              Practice · Day {day.dayNumber}
            </span>
            <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
              {day.theme} — write your own
            </h1>
            <p className="mt-1 max-w-2xl text-[var(--color-text-muted)]">
              Try writing a prompt from scratch. Load the template if you want a
              scaffold. Save your work to your local prompt library.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={loadTemplate}
              className="inline-flex items-center gap-2 rounded-md border border-border bg-[var(--color-surface)] px-3 py-2 text-sm hover:bg-[var(--color-surface-2)]"
            >
              <FileCode2 className="h-4 w-4" /> Load template
            </button>
            <button
              onClick={handleSave}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
            >
              <Save className="h-4 w-4" /> Save
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          {/* Editor */}
          <div className="rounded-xl border border-border bg-[var(--color-code-bg)]"
               style={{ boxShadow: `inset 0 2px 0 0 ${day.accentColor}` }}>
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-2 text-xs text-[var(--color-text-faint)]">
              <span className="font-mono uppercase tracking-wider">your-prompt.txt</span>
              <span>{charCount.toLocaleString()} chars · ~{tokenEstimate} tokens</span>
            </div>
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={`Write your ${day.theme.toLowerCase()} prompt here...\n\nUse {VARIABLE_NAME} for placeholders.`}
              spellCheck={false}
              className="min-h-[520px] w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-[1.65] text-foreground outline-none placeholder:text-[var(--color-text-faint)]"
            />
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-[var(--color-surface)] p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Sparkles className="h-3.5 w-3.5" style={{ color: day.accentColor }} />
                Today's rubric
              </div>
              <ul className="mt-3 space-y-2 text-sm">
                {day.keyRules.map((r, i) => (
                  <li key={i} className="flex gap-2 text-foreground/90">
                    <span style={{ color: day.accentColor }}>▸</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-border bg-[var(--color-surface)] p-5">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Variables detected
              </div>
              {variables.length === 0 ? (
                <p className="mt-3 text-sm text-[var(--color-text-faint)]">
                  No <code className="font-mono text-amber-400">{"{VARIABLES}"}</code> found yet.
                </p>
              ) : (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {variables.map((v) => (
                    <li
                      key={v}
                      className="rounded-md border border-border bg-[var(--color-code-bg)] px-2 py-0.5 font-mono text-xs font-semibold text-amber-400"
                    >
                      {"{" + v + "}"}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-dashed border-border bg-transparent p-5 text-sm text-[var(--color-text-muted)]">
              <p className="font-semibold text-foreground">Live testing coming soon</p>
              <p className="mt-2 leading-relaxed">
                Connecting your prompt to a live model with AI-powered feedback
                is the next milestone. For now, save your work — the editor
                preserves your variables and structure.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}