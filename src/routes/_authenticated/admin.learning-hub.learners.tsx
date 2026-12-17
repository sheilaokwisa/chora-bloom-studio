import { createFileRoute } from "@tanstack/react-router";
import { LearnersPanel } from "@/components/learning-hub/LearnersPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/learners")({
  head: () => ({
    meta: [
      { title: "Learners & Consent — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LearnersPanel,
});
