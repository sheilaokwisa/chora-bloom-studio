import { createFileRoute } from "@tanstack/react-router";
import { AttendancePanel } from "@/components/learning-hub/AttendancePanel";

export const Route = createFileRoute("/_authenticated/admin/learning-hub/attendance")({
  head: () => ({
    meta: [
      { title: "Attendance — Learning Hub — ChoraNami Admin" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AttendancePanel,
});
