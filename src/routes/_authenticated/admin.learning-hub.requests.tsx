import { createFileRoute } from "@tanstack/react-router";
import { RequestsPanel } from "@/components/learning-hub/RequestsPanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/requests")({
  head: () => ({
    meta: [
      { title: "Access requests — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: RequestsPanel,
});
