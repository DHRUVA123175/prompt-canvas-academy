import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Brain, Code2, Target } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { Orbs } from "@/components/Orbs";
import { DayCard } from "@/components/DayCard";
import { PromptBlock } from "@/components/PromptBlock";
import { curriculum } from "@/lib/curriculum";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "PromptCraft Academy — Write AI Prompts Like a Senior Engineer" },
      {
        name: "description",
        content:
          "A 14-day course. 28 production-grade prompts across customer support, finance, healthcare, legal, agents, and Bolt/Lovable apps. Zero fluff.",
      },
      { property: "og:title", content: "PromptCraft Academy" },
      {
        property: "og:description",
        content: "14 days. 28 production-grade prompts. Zero fluff.",
      },
    ],
  }),
  component: Landing,
});

function Landing() {
  const week1 = curriculum.filter((d) => d.week === 1);
  const week2 = curriculum.filter((d) => d.week === 2);

  const sample = `You are a Tier-1 customer support agent at {COMPANY_NAME}.
Your job has three parts, in order:
  1. Classify the ticket into exactly one category.
  2. Decide whether to escalate. Escalate ONLY if ...
  3. Draft a reply (max 120 words) that:
     - addresses the user by first name
     - never apologizes more than once
     - never promises a timeline you cannot keep

Respond with valid JSON only.`;

  return (
    <div className="min-h-screen">
      <SiteHeader />

      {/* HERO */}
      <section className="relative overflow-hidden">
        <Orbs />
        <div className="mx-auto max-w-7xl px-4 pb-24 pt-20 sm:px-6 lg:pt-28">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/60 px-3 py-1 text-xs text-[var(--color-text-muted)] backdrop-blur">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-violet)]" />
                14 days · 28 prompts · ships Mondays
              </div>
              <h1 className="mt-5 text-5xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
                Write AI prompts <br />
                like a <span className="text-gradient-violet">senior engineer.</span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-[var(--color-text-muted)]">
                A 14-day course. 28 production-grade prompts across support,
                finance, healthcare, legal, agents, and Bolt/Lovable apps.
                Zero fluff.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/course/day/$dayNumber"
                  params={{ dayNumber: "1" }}
                  className="group inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-[var(--color-violet-dark)] glow-violet"
                >
                  Start free course
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  to="/course"
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-transparent px-5 py-3 text-sm font-semibold text-foreground transition-colors hover:border-[var(--color-border-light)] hover:bg-[var(--color-surface)]"
                >
                  View curriculum
                </Link>
              </div>
            </div>

            <div className="relative">
              <div className="absolute -inset-6 -z-10 rounded-3xl bg-gradient-to-br from-[#7C3AED]/30 to-[#06B6D4]/20 blur-2xl" />
              <PromptBlock code={sample} accentColor="#F59E0B" collapsible={false} />
            </div>
          </div>
        </div>
      </section>

      {/* SOCIAL */}
      <section className="border-y border-border/60 bg-[var(--color-surface)]/40">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 py-8 sm:px-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--color-text-faint)]">
            Used by engineers shipping at
          </p>
          <div className="flex flex-wrap items-center gap-x-10 gap-y-3 text-sm font-semibold text-[var(--color-text-muted)]">
            <span>◇ Stripe</span>
            <span>△ Linear</span>
            <span>◐ Notion</span>
            <span>✦ Vercel</span>
            <span>◢ Anthropic</span>
          </div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
        <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          What you'll actually learn.
        </h2>
        <p className="mt-3 max-w-xl text-[var(--color-text-muted)]">
          Every day teaches one production technique through two real prompts —
          across domains you'll actually ship into.
        </p>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          <FeatureCard
            icon={<Target className="h-5 w-5" />}
            title="Production-ready output"
            body="Schemas, refusals, error paths — the part of prompting that survives the second user."
            accent="#F59E0B"
          />
          <FeatureCard
            icon={<Brain className="h-5 w-5" />}
            title="Domain intelligence"
            body="Healthcare, finance, legal, support. The constraints that matter are the ones the domain demands."
            accent="#06B6D4"
          />
          <FeatureCard
            icon={<Code2 className="h-5 w-5" />}
            title="Bolt &amp; Lovable mastery"
            body="Two full days on app-generation prompts: how to write specs an agent can actually build."
            accent="#8B5CF6"
          />
        </div>
      </section>

      {/* CURRICULUM PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">The curriculum</h2>
            <p className="mt-2 text-[var(--color-text-muted)]">
              Two weeks. Foundations, then mastery.
            </p>
          </div>
          <Link
            to="/course"
            className="hidden text-sm text-[var(--color-text-muted)] hover:text-foreground sm:inline-flex"
          >
            See all 14 days →
          </Link>
        </div>

        <div className="mt-10 space-y-10">
          <WeekRow title="Week 1 — Foundations" days={week1} />
          <WeekRow title="Week 2 — Mastery" days={week2} />
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden border-t border-border/60">
        <div
          className="absolute inset-0 -z-10 opacity-30"
          style={{
            background:
              "radial-gradient(circle at 50% 0%, #7C3AED 0%, transparent 60%)",
          }}
        />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
            Start your 14-day transformation today.
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[var(--color-text-muted)]">
            Free, browser-based, no account required. Your progress saves
            locally — pick up where you left off.
          </p>
          <Link
            to="/course/day/$dayNumber"
            params={{ dayNumber: "1" }}
            className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-all hover:bg-[var(--color-violet-dark)] glow-violet"
          >
            Begin Day 1 <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-border/60 py-8 text-center text-xs text-[var(--color-text-faint)]">
        © {new Date().getFullYear()} PromptCraft Academy · Built for prompt engineers
      </footer>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  body,
  accent,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  accent: string;
}) {
  return (
    <div className="rounded-2xl border border-border bg-[var(--color-surface)] p-6 transition-colors hover:border-[var(--color-border-light)]">
      <div
        className="inline-flex h-10 w-10 items-center justify-center rounded-lg"
        style={{
          background: `color-mix(in oklab, ${accent} 18%, transparent)`,
          color: accent,
        }}
      >
        {icon}
      </div>
      <h3 className="mt-4 text-lg font-semibold">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">{body}</p>
    </div>
  );
}

function WeekRow({ title, days }: { title: string; days: typeof curriculum }) {
  return (
    <div>
      <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
        {title}
      </h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {days.map((d, i) => (
          <DayCard key={d.dayNumber} day={d} status="not_started" index={i} />
        ))}
      </div>
    </div>
  );
}
