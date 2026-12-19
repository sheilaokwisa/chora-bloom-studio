import { createFileRoute } from "@tanstack/react-router";
import { SchoolsPanel } from "@/components/learning-hub/SchoolsPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/schools")({
  head: () => ({
    meta: [
      { title: "Schools — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SchoolsPanel,
});
