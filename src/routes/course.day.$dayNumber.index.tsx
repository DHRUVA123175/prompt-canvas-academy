import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import confetti from "canvas-confetti";
import { PromptBlock } from "@/components/PromptBlock";
import { curriculum, getDay, type CurriculumDay } from "@/lib/curriculum";
import { useProgress } from "@/lib/progress-store";

export const Route = createFileRoute("/course/day/$dayNumber/")({
  loader: ({ params }) => {
    const day = getDay(Number(params.dayNumber));
    if (!day) throw notFound();
    return { day };
  },
  head: ({ loaderData }) => {
    const d = loaderData?.day;
    if (!d) return { meta: [{ title: "Day not found" }] };
    return {
      meta: [
        { title: `Day ${d.dayNumber}: ${d.theme} — PromptCraft Academy` },
        { name: "description", content: `${d.theme} for ${d.domain}. ${d.metaSkill}` },
        { property: "og:title", content: `Day ${d.dayNumber}: ${d.theme}` },
        { property: "og:description", content: d.metaSkill },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center text-center">
      <div>
        <p className="text-5xl font-bold">404</p>
        <p className="mt-2 text-[var(--color-text-muted)]">That day isn't in this course.</p>
        <Link to="/course" className="mt-4 inline-block text-primary">
          ← Back to curriculum
        </Link>
      </div>
    </div>
  ),
  component: DayPage,
});

function DayPage() {
  const { day } = Route.useLoaderData() as { day: CurriculumDay };
  const navigate = useNavigate();
  const status = useProgress((s) => s.progress[day.dayNumber] ?? "not_started");
  const completeDay = useProgress((s) => s.completeDay);
  const setStatus = useProgress((s) => s.setStatus);
  const [scrolledEnough, setScrolledEnough] = useState(false);

  useEffect(() => {
    if (status === "not_started") setStatus(day.dayNumber, "in_progress");
  }, [day.dayNumber, status, setStatus]);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const ratio = (window.scrollY + window.innerHeight) / doc.scrollHeight;
      if (ratio > 0.7) setScrolledEnough(true);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [day.dayNumber]);

  const prevDay = curriculum.find((d) => d.dayNumber === day.dayNumber - 1);
  const nextDay = curriculum.find((d) => d.dayNumber === day.dayNumber + 1);

  const handleComplete = () => {
    completeDay(day.dayNumber);
    confetti({
      particleCount: 80,
      spread: 70,
      origin: { y: 0.7 },
      colors: [day.accentColor, "#7C3AED", "#06B6D4", "#F1F0FF"],
    });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <Link
          to="/course"
          className="inline-flex items-center gap-1.5 text-sm text-[var(--color-text-muted)] hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Curriculum
        </Link>

        <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_280px]">
          {/* CONTENT */}
          <article className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wider"
                style={{
                  background: `color-mix(in oklab, ${day.accentColor} 20%, transparent)`,
                  color: day.accentColor,
                }}
              >
                Day {day.dayNumber} of 14
              </span>
              <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-[var(--color-text-muted)]">
                {day.domain}
              </span>
              <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-mono text-[var(--color-text-muted)]">
                {day.skillTag}
              </span>
              <span className="text-xs text-[var(--color-text-faint)]">
                {day.estimatedMinutes} min read
              </span>
            </div>

            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl">{day.theme}</h1>

            {/* Concept */}
            <Section title="The concept" accent={day.accentColor}>
              <p className="text-lg leading-relaxed text-foreground/90">{day.concept}</p>
              <div
                className="mt-6 rounded-xl border-l-4 bg-[var(--color-surface)] p-5"
                style={{ borderColor: day.accentColor }}
              >
                <p className="text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Key insight
                </p>
                <p className="mt-2 text-lg leading-relaxed">{day.metaSkill}</p>
              </div>
            </Section>

            {day.prompts.map((p, idx) => (
              <Section key={idx} title={`Prompt ${idx + 1}: ${p.title}`} accent={day.accentColor}>
                <div className="rounded-xl border border-border bg-[var(--color-surface)]/70 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Scenario
                  </p>
                  <p className="mt-2 text-[15px] leading-relaxed text-foreground/90">
                    {p.scenario}
                  </p>
                </div>

                <PromptBlock code={p.promptText} accentColor={day.accentColor} />

                <h3 className="mt-8 text-xl font-semibold">Why this works</h3>
                <ol className="mt-4 space-y-4">
                  {p.breakdown.map((b, j) => (
                    <li key={j} className="flex gap-4">
                      <span
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold text-black"
                        style={{ background: day.accentColor }}
                      >
                        {j + 1}
                      </span>
                      <div>
                        <p className="font-semibold">{b.point}</p>
                        <p className="mt-1 text-sm leading-relaxed text-[var(--color-text-muted)]">
                          {b.explanation}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </Section>
            ))}

            {/* Meta-skill */}
            <Section title="The meta-skill" accent={day.accentColor}>
              <div
                className="rounded-2xl border bg-[var(--color-surface)] p-6"
                style={{
                  borderColor: `color-mix(in oklab, ${day.accentColor} 40%, var(--color-border))`,
                  boxShadow: `0 0 0 1px color-mix(in oklab, ${day.accentColor} 25%, transparent), 0 12px 40px -20px ${day.accentColor}`,
                }}
              >
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  <Sparkles className="h-3.5 w-3.5" style={{ color: day.accentColor }} />
                  Take this with you
                </div>
                <p className="mt-3 text-xl leading-relaxed">{day.metaSkill}</p>
              </div>
            </Section>

            {/* Actions */}
            <div className="mt-12 flex flex-wrap items-center gap-3 border-t border-border pt-8">
              <button
                onClick={handleComplete}
                disabled={!scrolledEnough || status === "completed"}
                className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all enabled:hover:bg-[var(--color-violet-dark)] disabled:cursor-not-allowed disabled:opacity-50"
                style={
                  status === "completed"
                    ? { background: day.accentColor, color: "#000" }
                    : undefined
                }
              >
                {status === "completed" ? (
                  <>
                    <Check className="h-4 w-4" /> Completed
                  </>
                ) : (
                  <>Mark day complete</>
                )}
              </button>
              <Link
                to="/course/day/$dayNumber/practice"
                params={{ dayNumber: String(day.dayNumber) }}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-border px-5 py-3 text-sm font-semibold transition-colors hover:bg-[var(--color-surface)]"
              >
                Practice in new tab <ArrowRight className="h-4 w-4" />
              </Link>
              {!scrolledEnough && status !== "completed" && (
                <span className="text-xs text-[var(--color-text-faint)]">
                  Read through the lesson to unlock
                </span>
              )}
            </div>

            {status === "completed" && day.dayNumber === curriculum.length && (
              <div
                className="mt-8 rounded-2xl border p-6"
                style={{
                  borderColor: `color-mix(in oklab, ${day.accentColor} 50%, var(--color-border))`,
                  background: `linear-gradient(135deg, color-mix(in oklab, ${day.accentColor} 15%, var(--color-surface)), var(--color-surface))`,
                }}
              >
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  Course complete
                </p>
                <h3 className="mt-2 text-2xl font-bold">You shipped all 14 days.</h3>
                <p className="mt-1 text-[var(--color-text-muted)]">
                  Your completion certificate is ready to download.
                </p>
                <Link
                  to="/certificate"
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
                >
                  Get your certificate <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}

            {/* Nav */}
            <div className="mt-10 flex items-center justify-between border-t border-border pt-6">
              {prevDay ? (
                <button
                  onClick={() =>
                    navigate({
                      to: "/course/day/$dayNumber",
                      params: { dayNumber: String(prevDay.dayNumber) },
                    })
                  }
                  className="group text-left"
                >
                  <div className="text-xs text-[var(--color-text-faint)]">← Previous</div>
                  <div className="text-sm font-medium text-[var(--color-text-muted)] group-hover:text-foreground">
                    Day {prevDay.dayNumber}: {prevDay.theme}
                  </div>
                </button>
              ) : (
                <span />
              )}
              {nextDay ? (
                <button
                  onClick={() =>
                    navigate({
                      to: "/course/day/$dayNumber",
                      params: { dayNumber: String(nextDay.dayNumber) },
                    })
                  }
                  className="group text-right"
                >
                  <div className="text-xs text-[var(--color-text-faint)]">Next →</div>
                  <div className="text-sm font-medium text-[var(--color-text-muted)] group-hover:text-foreground">
                    Day {nextDay.dayNumber}: {nextDay.theme}
                  </div>
                </button>
              ) : (
                <span />
              )}
            </div>
          </article>

          {/* SIDEBAR */}
          <aside className="lg:sticky lg:top-20 lg:h-fit">
            <div className="rounded-2xl border border-border bg-[var(--color-surface)] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Today's progress
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                <Checkitem on={true} label="Concept" accent={day.accentColor} />
                <Checkitem
                  on={scrolledEnough}
                  label="Both prompts"
                  accent={day.accentColor}
                />
                <Checkitem
                  on={status === "completed"}
                  label="Marked complete"
                  accent={day.accentColor}
                />
              </ul>
            </div>

            <div className="mt-4 rounded-2xl border border-border bg-[var(--color-surface)] p-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Quick reference
              </p>
              <ul className="mt-3 space-y-2 text-sm text-foreground/90">
                {day.keyRules.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span style={{ color: day.accentColor }}>▸</span>
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
    </main>
  );
}

function Section({
  title,
  accent,
  children,
}: {
  title: string;
  accent: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <h2
        className="border-l-4 pl-3 text-2xl font-bold tracking-tight sm:text-3xl"
        style={{ borderColor: accent }}
      >
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Checkitem({ on, label, accent }: { on: boolean; label: string; accent: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded border"
        style={{
          borderColor: on ? accent : "var(--color-border)",
          background: on ? accent : "transparent",
        }}
      >
        {on && <Check className="h-3 w-3 text-black" strokeWidth={3} />}
      </span>
      <span className={on ? "text-foreground" : "text-[var(--color-text-muted)]"}>{label}</span>
    </li>
  );
}