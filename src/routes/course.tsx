import { createFileRoute, Outlet } from "@tanstack/react-router";
import { SiteHeader } from "@/components/SiteHeader";

export const Route = createFileRoute("/course")({
  component: () => (
    <div className="min-h-screen">
      <SiteHeader />
      <Outlet />
    </div>
  ),
});