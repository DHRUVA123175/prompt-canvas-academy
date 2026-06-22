import { createFileRoute } from "@tanstack/react-router";
import { DayCard } from "@/components/DayCard";
import { curriculum } from "@/lib/curriculum";
import { useProgress } from "@/lib/progress-store";

export const Route = createFileRoute("/course/")({
  head: () => ({
    meta: [
      { title: "Curriculum — PromptCraft Academy" },
      {
        name: "description",
        content:
          "All 14 days of the PromptCraft curriculum, from role framing to capstone.",
      },
    ],
  }),
  component: CourseIndex,
});

function CourseIndex() {
  const progress = useProgress((s) => s.progress);
  const week1 = curriculum.filter((d) => d.week === 1);
  const week2 = curriculum.filter((d) => d.week === 2);

  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">The curriculum</h1>
      <p className="mt-3 max-w-2xl text-[var(--color-text-muted)]">
        Two weeks. Each day, one technique, two production prompts, one
        generalizable meta-skill. Read it once, practice it forever.
      </p>

      <Week title="Week 1 — Foundations" days={week1} progress={progress} />
      <Week title="Week 2 — Mastery" days={week2} progress={progress} />
    </main>
  );
}

function Week({
  title,
  days,
  progress,
}: {
  title: string;
  days: typeof curriculum;
  progress: Record<number, string>;
}) {
  return (
    <section className="mt-12">
      <h2 className="mb-5 text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {title}
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {days.map((d, i) => (
          <DayCard
            key={d.dayNumber}
            day={d}
            index={i}
            status={(progress[d.dayNumber] as never) ?? "not_started"}
          />
        ))}
      </div>
    </section>
  );
}