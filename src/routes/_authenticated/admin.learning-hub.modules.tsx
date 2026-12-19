import { createFileRoute } from "@tanstack/react-router";
import { ModuleWorkspace } from "@/components/learning-hub/ModuleWorkspace";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/modules")({
  head: () => ({
    meta: [
      { title: "Modules & Lessons — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ModuleWorkspace,
});
