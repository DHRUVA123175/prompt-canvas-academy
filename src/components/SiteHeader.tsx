import { Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md"
            style={{ background: "linear-gradient(135deg, #7C3AED, #06B6D4)" }}
          >
            <Sparkles className="h-3.5 w-3.5 text-white" />
          </span>
          <span>PromptCraft Academy</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <NavLink to="/course">Curriculum</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <Link
            to="/course/day/$dayNumber"
            params={{ dayNumber: "1" }}
            className="ml-2 inline-flex items-center rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-[var(--color-violet-dark)]"
          >
            Start Day 1
          </Link>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ to, children }: { to: "/course" | "/dashboard"; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="rounded-md px-3 py-1.5 text-[var(--color-text-muted)] transition-colors hover:bg-[var(--color-surface-2)] hover:text-foreground"
      activeProps={{ className: "text-foreground" }}
    >
      {children}
    </Link>
  );
}