import { createFileRoute, Outlet, Link, notFound } from "@tanstack/react-router";
import { getDay } from "@/lib/curriculum";

export const Route = createFileRoute("/course/day/$dayNumber")({
  loader: ({ params }) => {
    const day = getDay(Number(params.dayNumber));
    if (!day) throw notFound();
    return { day };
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
  component: () => <Outlet />,
});
