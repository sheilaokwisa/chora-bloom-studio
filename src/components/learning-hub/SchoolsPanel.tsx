import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Pencil, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { listSchools, upsertSchool } from "@/lib/learning-hub.people.functions";
import { ErrorNote, Field, Loading, Panel, EmptyState, PageHeader } from "./kit";
import { nativeFieldClass } from "./format";
import { StatusBadge } from "./StatusBadge";
import { HUB_AREAS } from "./content";

type School = { id: string; name: string; status: "active" | "inactive"; learnerCount: number };
const area = HUB_AREAS.find((a) => a.to.endsWith("/schools"))!;

export function SchoolsPanel() {
  const queryClient = useQueryClient();
  const listFn = useServerFn(listSchools);
  const saveFn = useServerFn(upsertSchool);
  const [editing, setEditing] = useState<School | "new" | null>(null);
  const [name, setName] = useState("");
  const [status, setStatus] = useState<"active" | "inactive">("active");

  const schoolsQ = useQuery({ queryKey: ["learning-schools"], queryFn: () => listFn() });
  const saveM = useMutation({
    mutationFn: () =>
      saveFn({
        data: {
          id: editing && editing !== "new" ? editing.id : undefined,
          name: name.trim(),
          status,
        },
      }),
    onSuccess: () => {
      setEditing(null);
      queryClient.invalidateQueries({ queryKey: ["learning-schools"] });
      queryClient.invalidateQueries({ queryKey: ["learning-overview"] });
    },
  });

  function open(school: School | "new") {
    setEditing(school);
    setName(school === "new" ? "" : school.name);
    setStatus(school === "new" ? "active" : school.status);
    saveM.reset();
  }

  return (
    <div className="space-y-8">
      <PageHeader
        eyebrow="Learning Hub"
        title={area.label}
        Icon={area.Icon}
        summary={area.summary}
        action={
          <Button type="button" onClick={() => open("new")}>
            <Plus className="h-4 w-4" /> Add school
          </Button>
        }
      />

      {editing ? (
        <Panel title={editing === "new" ? "New school" : "Edit school"}>
          <form
            className="grid gap-4 sm:grid-cols-2"
            onSubmit={(e) => {
              e.preventDefault();
              saveM.mutate();
            }}
          >
            <Field label="School name" htmlFor="school-name">
              <Input
                id="school-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={saveM.isPending}
              />
            </Field>
            <Field label="Status" htmlFor="school-status">
              <select
                id="school-status"
                className={nativeFieldClass}
                value={status}
                onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                disabled={saveM.isPending}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </Field>
            <div className="sm:col-span-2">
              <ErrorNote error={saveM.error} />
            </div>
            <div className="flex gap-3 sm:col-span-2">
              <Button type="submit" disabled={saveM.isPending || name.trim().length < 2}>
                Save school
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </Panel>
      ) : null}

      <Panel
        title="Partner schools"
        description="Every learner and class belongs to exactly one school."
      >
        {schoolsQ.isLoading ? <Loading /> : null}
        <ErrorNote error={schoolsQ.error} />
        {schoolsQ.data && schoolsQ.data.length === 0 ? (
          <EmptyState>No schools yet.</EmptyState>
        ) : null}
        {schoolsQ.data && schoolsQ.data.length > 0 ? (
          <ul className="divide-y divide-border">
            {(schoolsQ.data as School[]).map((s) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium">{s.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {s.learnerCount} learner{s.learnerCount === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={s.status} />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => open(s)}
                    aria-label={`Edit ${s.name}`}
                  >
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </Panel>
    </div>
  );
}
