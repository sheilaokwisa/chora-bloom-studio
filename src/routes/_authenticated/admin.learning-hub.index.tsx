import { createFileRoute } from "@tanstack/react-router";
import { OverviewDashboard } from "@/components/learning-hub/OverviewDashboard";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/")({
  component: OverviewDashboard,
});
