import { createFileRoute } from "@tanstack/react-router";
import { ProgressPanel } from "@/components/learning-hub/ProgressPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/progress")({
  head: () => ({
    meta: [
      { title: "Progress — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProgressPanel,
});
