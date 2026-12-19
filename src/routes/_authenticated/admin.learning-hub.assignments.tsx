import { createFileRoute } from "@tanstack/react-router";
import { AssignmentsPanel } from "@/components/learning-hub/AssignmentsPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/assignments")({
  head: () => ({
    meta: [
      { title: "Assignments & Projects — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AssignmentsPanel,
});
