import { createFileRoute } from "@tanstack/react-router";
import { ClassesPanel } from "@/components/learning-hub/ClassesPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/classes")({
  head: () => ({
    meta: [
      { title: "Terms & Classes — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ClassesPanel,
});
