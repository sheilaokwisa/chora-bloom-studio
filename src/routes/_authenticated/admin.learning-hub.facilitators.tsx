import { createFileRoute } from "@tanstack/react-router";
import { FacilitatorsPanel } from "@/components/learning-hub/FacilitatorsPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/facilitators")({
  head: () => ({
    meta: [
      { title: "Facilitators & Staff — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: FacilitatorsPanel,
});
