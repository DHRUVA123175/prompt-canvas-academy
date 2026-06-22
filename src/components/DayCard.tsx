import { Link } from "@tanstack/react-router";
import { Check, Lock, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import type { CurriculumDay } from "@/lib/curriculum";
import type { DayStatus } from "@/lib/progress-store";

export function DayCard({
  day,
  status,
  isCurrent,
  index = 0,
  locked = false,
}: {
  day: CurriculumDay;
  status: DayStatus;
  isCurrent?: boolean;
  index?: number;
  locked?: boolean;
}) {
  const isDone = status === "completed";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
    >
      <Link
        to="/course/day/$dayNumber"
        params={{ dayNumber: String(day.dayNumber) }}
        className="group relative block overflow-hidden rounded-2xl border border-border bg-[var(--color-surface)] p-5 transition-all duration-200 hover:-translate-y-1 hover:border-[var(--color-border-light)] hover:bg-[var(--color-surface-2)]"
        style={
          isCurrent
            ? { boxShadow: `0 0 0 1px ${day.accentColor}, 0 10px 30px -15px ${day.accentColor}` }
            : undefined
        }
      >
        <span
          className="absolute left-0 top-0 h-full w-1"
          style={{ background: day.accentColor }}
        />
        <div className="flex items-start justify-between gap-3">
          <div>
            <div
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider"
              style={{
                background: `color-mix(in oklab, ${day.accentColor} 18%, transparent)`,
                color: day.accentColor,
              }}
            >
              Day {day.dayNumber}
            </div>
            <h3 className="mt-3 text-lg font-semibold leading-tight text-foreground">
              {day.theme}
            </h3>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">{day.domain}</p>
          </div>
          <div className="shrink-0">
            {locked ? (
              <Lock className="h-4 w-4 text-[var(--color-text-faint)]" />
            ) : isDone ? (
              <div
                className="flex h-7 w-7 items-center justify-center rounded-full"
                style={{ background: day.accentColor }}
              >
                <Check className="h-4 w-4 text-black" strokeWidth={3} />
              </div>
            ) : isCurrent ? (
              <Sparkles className="h-4 w-4" style={{ color: day.accentColor }} />
            ) : null}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs text-[var(--color-text-faint)]">
          <span className="rounded-md border border-border/80 px-2 py-0.5 font-mono">
            {day.skillTag}
          </span>
          <span>{day.estimatedMinutes} min</span>
        </div>
      </Link>
    </motion.div>
  );
}