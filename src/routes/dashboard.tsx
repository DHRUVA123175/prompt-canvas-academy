import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, BookOpen, Sparkles, Trash2, Trophy } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { ProgressRing } from "@/components/ProgressRing";
import { DayCard } from "@/components/DayCard";
import { curriculum } from "@/lib/curriculum";
import { useProgress } from "@/lib/progress-store";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard — PromptCraft Academy" },
      { name: "description", content: "Your progress through the 14-day course." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const progress = useProgress((s) => s.progress);
  const streak = useProgress((s) => s.streak);
  const savedPrompts = useProgress((s) => s.savedPrompts);
  const deletePrompt = useProgress((s) => s.deletePrompt);

  const completedCount = curriculum.filter((d) => progress[d.dayNumber] === "completed").length;
  const inProgress = curriculum.find(
    (d) => progress[d.dayNumber] !== "completed",
  );
  const promptsLearned = completedCount * 2;
  const skills = [...new Set(curriculum.filter((d) => progress[d.dayNumber] === "completed").map((d) => d.skillTag))];

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Welcome back.</h1>
        <p className="mt-2 text-[var(--color-text-muted)]">
          {inProgress
            ? `Day ${inProgress.dayNumber} of your journey — ${inProgress.theme}.`
            : "You've completed the course. Time to ship."}
        </p>

        <section className="mt-10 grid gap-8 lg:grid-cols-[auto_1fr] lg:items-center">
          <div className="flex justify-center lg:justify-start">
            <ProgressRing
              value={completedCount / curriculum.length}
              sublabel={`${completedCount} of ${curriculum.length} days`}
            />
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Days completed" value={completedCount} accent="#7C3AED" />
            <Stat label="Prompts learned" value={promptsLearned} accent="#06B6D4" icon={<BookOpen className="h-4 w-4" />} />
            <Stat label="Current streak" value={streak} accent="#F59E0B" icon={<Flame className="h-4 w-4" />} />
            <Stat label="Skills unlocked" value={skills.length} accent="#10B981" icon={<Sparkles className="h-4 w-4" />} />
          </div>
        </section>

        {inProgress && (
          <section className="mt-10">
            <div
              className="rounded-2xl border border-border p-6"
              style={{
                background: `linear-gradient(135deg, color-mix(in oklab, ${inProgress.accentColor} 15%, var(--color-surface)), var(--color-surface))`,
              }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                Continue learning
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Day {inProgress.dayNumber}: {inProgress.theme}
              </h2>
              <p className="mt-2 text-[var(--color-text-muted)]">{inProgress.metaSkill}</p>
              <Link
                to="/course/day/$dayNumber"
                params={{ dayNumber: String(inProgress.dayNumber) }}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
              >
                Resume →
              </Link>
            </div>
          </section>
        )}

        {!inProgress && completedCount === curriculum.length && (
          <section className="mt-10">
            <div
              className="rounded-2xl border p-6"
              style={{
                borderColor: "color-mix(in oklab, #F59E0B 50%, var(--color-border))",
                background:
                  "linear-gradient(135deg, color-mix(in oklab, #F59E0B 16%, var(--color-surface)), var(--color-surface))",
              }}
            >
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" /> Course complete
              </div>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                You finished all 14 days.
              </h2>
              <p className="mt-2 text-[var(--color-text-muted)]">
                Download your certificate and put it somewhere visible.
              </p>
              <Link
                to="/certificate"
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-[var(--color-violet-dark)]"
              >
                View certificate →
              </Link>
            </div>
          </section>
        )}

        <section className="mt-12">
          <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Week 1
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {curriculum
              .filter((d) => d.week === 1)
              .map((d, i) => (
                <DayCard
                  key={d.dayNumber}
                  day={d}
                  index={i}
                  status={(progress[d.dayNumber] as never) ?? "not_started"}
                  isCurrent={inProgress?.dayNumber === d.dayNumber}
                />
              ))}
          </div>

          <h2 className="mb-4 mt-10 text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
            Week 2
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {curriculum
              .filter((d) => d.week === 2)
              .map((d, i) => (
                <DayCard
                  key={d.dayNumber}
                  day={d}
                  index={i}
                  status={(progress[d.dayNumber] as never) ?? "not_started"}
                  isCurrent={inProgress?.dayNumber === d.dayNumber}
                />
              ))}
          </div>
        </section>

        {skills.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold">Skills unlocked</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              {skills.map((s) => (
                <span
                  key={s}
                  className="rounded-full border border-border bg-[var(--color-surface)] px-3 py-1 text-sm"
                >
                  {s}
                </span>
              ))}
            </div>
          </section>
        )}

        {savedPrompts.length > 0 && (
          <section className="mt-12">
            <h2 className="text-2xl font-bold">My prompt library</h2>
            <ul className="mt-4 space-y-3">
              {savedPrompts.map((p) => (
                <li
                  key={p.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-[var(--color-surface)] p-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{p.title}</p>
                    <p className="mt-1 truncate font-mono text-xs text-[var(--color-text-muted)]">
                      {p.content.slice(0, 120)}
                    </p>
                  </div>
                  <button
                    onClick={() => deletePrompt(p.id)}
                    className="shrink-0 rounded-md p-2 text-[var(--color-text-muted)] hover:bg-[var(--color-surface-2)] hover:text-destructive"
                    aria-label="Delete prompt"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
  icon,
}: {
  label: string;
  value: number;
  accent: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-border bg-[var(--color-surface)] p-4">
      <div
        className="flex h-8 w-8 items-center justify-center rounded-md"
        style={{
          background: `color-mix(in oklab, ${accent} 18%, transparent)`,
          color: accent,
        }}
      >
        {icon ?? <Sparkles className="h-4 w-4" />}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-xs text-[var(--color-text-muted)]">{label}</p>
    </div>
  );
}