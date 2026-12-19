import { useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Lesson } from "./types";

// Publishing and submission happen only through the approval workflow.
// This form can only keep a lesson as a draft or archive it.
type EditableStatus = "draft" | "archived";
const STATUSES: EditableStatus[] = ["draft", "archived"];

export function LessonForm({
  moduleTitle,
  initial,
  onCancel,
  onSave,
}: {
  moduleTitle: string;
  initial?: Lesson;
  onCancel: () => void;
  onSave: (values: {
    title: string;
    content: string;
    sort_order: number;
    status: EditableStatus;
  }) => Promise<void>;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [sortOrder, setSortOrder] = useState(initial?.sort_order ?? 0);
  const [status, setStatus] = useState<EditableStatus>(
    initial?.status === "archived" ? "archived" : "draft",
  );
  const [busy, setBusy] = useState(false);

  const isValid = title.trim().length > 0;

  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        if (!isValid) return;
        setBusy(true);
        try {
          await onSave({
            title: title.trim(),
            content: content.trim(),
            sort_order: sortOrder,
            status,
          });
        } finally {
          setBusy(false);
        }
      }}
      className="rounded-lg border border-dashed border-input bg-card/60 p-5"
      aria-labelledby="lesson-form-title"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 id="lesson-form-title" className="font-display text-lg">
          {initial ? "Edit lesson" : "New lesson"} in {moduleTitle}
        </h3>
      </div>

      <div className="mt-5 space-y-4">
        <div className="space-y-2">
          <Label htmlFor="lesson-title">Lesson title</Label>
          <Input
            id="lesson-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter a lesson title"
            disabled={busy}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="lesson-content">Content</Label>
          <Textarea
            id="lesson-content"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write lesson content here…"
            rows={6}
            disabled={busy}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="lesson-sort-order">Sort order</Label>
            <Input
              id="lesson-sort-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(Number(e.target.value))}
              disabled={busy}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="lesson-status">Status</Label>
            <Select
              value={status}
              onValueChange={(v) => setStatus(v as EditableStatus)}
              disabled={busy}
            >
              <SelectTrigger id="lesson-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s.charAt(0).toUpperCase() + s.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">
          Publishing is handled by the approval workflow: submit for review, then a reviewer other
          than the author approves it. Choosing Draft keeps a published lesson live; Archived takes
          it off for learners.
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={!isValid || busy}>
          {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          {initial ? "Update lesson" : "Save lesson"}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
