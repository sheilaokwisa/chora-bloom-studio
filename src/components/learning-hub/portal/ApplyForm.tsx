import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowRight, GraduationCap, PenTool, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { submitAccessRequest } from "@/lib/learning-hub.portal.functions";
import { ErrorNote, Field } from "../kit";
import { nativeFieldClass } from "../format";

type Role = "student" | "tutor" | "reviewer";

const ROLE_COPY: Record<Role, { title: string; blurb: string; Icon: typeof GraduationCap }> = {
  student: {
    title: "Student",
    blurb:
      "Join AI for Teens. An administrator confirms your place once your guardian has consented.",
    Icon: GraduationCap,
  },
  tutor: {
    title: "Tutor",
    blurb: "Build modules, upload materials and set assignments for the classes you teach.",
    Icon: PenTool,
  },
  reviewer: {
    title: "Reviewer",
    blurb: "Check lessons written by tutors and approve them, or send them back with a reason.",
    Icon: ShieldCheck,
  },
};

export function ApplyForm({ onSubmitted }: { onSubmitted: () => void }) {
  const [role, setRole] = useState<Role>("student");
  const [form, setForm] = useState({
    displayName: "",
    phone: "",
    email: "",
    dateOfBirth: "",
    schoolName: "",
    guardianName: "",
    guardianPhone: "",
    guardianEmail: "",
    bio: "",
  });
  const submit = useServerFn(submitAccessRequest);
  const mutation = useMutation({
    mutationFn: () =>
      submit({
        data: {
          requestedRole: role,
          displayName: form.displayName.trim(),
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          dateOfBirth: role === "student" ? form.dateOfBirth || null : null,
          schoolName: form.schoolName.trim() || null,
          guardianName: role === "student" ? form.guardianName.trim() || null : null,
          guardianPhone: role === "student" ? form.guardianPhone.trim() || null : null,
          guardianEmail: role === "student" ? form.guardianEmail.trim() || null : null,
          bio: form.bio.trim() || null,
        },
      }),
    onSuccess: onSubmitted,
  });

  const set =
    (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm({ ...form, [k]: e.target.value });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
      <div className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Choose your path
        </p>
        {(Object.keys(ROLE_COPY) as Role[]).map((r) => {
          const copy = ROLE_COPY[r];
          const active = role === r;
          return (
            <button
              key={r}
              type="button"
              onClick={() => setRole(r)}
              aria-pressed={active}
              className={`flex w-full items-start gap-4 rounded-2xl border p-5 text-left transition ${
                active
                  ? "border-brand-gold bg-card shadow-lg"
                  : "border-border bg-card/60 hover:bg-card"
              }`}
            >
              <copy.Icon
                className={`mt-1 h-5 w-5 ${active ? "text-brand-gold" : "text-muted-foreground"}`}
                aria-hidden="true"
              />
              <span>
                <span className="block font-display text-lg">{copy.title}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{copy.blurb}</span>
              </span>
            </button>
          );
        })}
      </div>

      <form
        className="space-y-5 rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8"
        onSubmit={(e) => {
          e.preventDefault();
          mutation.mutate();
        }}
      >
        <div>
          <h2 className="font-display text-2xl">
            Apply as a {ROLE_COPY[role].title.toLowerCase()}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Nothing goes live until an administrator confirms it. You will see the decision here.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="ap-name">
            <input
              id="ap-name"
              className={nativeFieldClass}
              value={form.displayName}
              onChange={set("displayName")}
            />
          </Field>
          <Field label={role === "student" ? "Your phone (optional)" : "Phone"} htmlFor="ap-phone">
            <input
              id="ap-phone"
              className={nativeFieldClass}
              value={form.phone}
              onChange={set("phone")}
            />
          </Field>
          {role === "student" ? (
            <>
              <Field label="Date of birth" htmlFor="ap-dob">
                <input
                  id="ap-dob"
                  type="date"
                  className={nativeFieldClass}
                  value={form.dateOfBirth}
                  onChange={set("dateOfBirth")}
                />
              </Field>
              <Field label="School" htmlFor="ap-school">
                <input
                  id="ap-school"
                  className={nativeFieldClass}
                  value={form.schoolName}
                  onChange={set("schoolName")}
                />
              </Field>
              <Field label="Parent or guardian name" htmlFor="ap-gname">
                <input
                  id="ap-gname"
                  className={nativeFieldClass}
                  value={form.guardianName}
                  onChange={set("guardianName")}
                />
              </Field>
              <Field label="Parent or guardian phone" htmlFor="ap-gphone">
                <input
                  id="ap-gphone"
                  className={nativeFieldClass}
                  value={form.guardianPhone}
                  onChange={set("guardianPhone")}
                />
              </Field>
              <div className="sm:col-span-2">
                <Field label="Parent or guardian email (optional)" htmlFor="ap-gemail">
                  <input
                    id="ap-gemail"
                    type="email"
                    className={nativeFieldClass}
                    value={form.guardianEmail}
                    onChange={set("guardianEmail")}
                  />
                </Field>
              </div>
            </>
          ) : (
            <div className="sm:col-span-2">
              <Field
                label="Background and experience"
                htmlFor="ap-bio"
                hint="A few lines about what you teach or have made."
              >
                <textarea
                  id="ap-bio"
                  className={`${nativeFieldClass} h-28 py-2`}
                  value={form.bio}
                  onChange={set("bio")}
                />
              </Field>
            </div>
          )}
        </div>

        <ErrorNote error={mutation.error} />
        <Button
          type="submit"
          size="lg"
          disabled={mutation.isPending || form.displayName.trim().length < 2}
          className="w-full sm:w-auto"
        >
          Send application <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </form>
    </div>
  );
}
