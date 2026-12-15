import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  ArrowLeft,
  BookOpen,
  FolderOpen,
  KeyRound,
  Loader2,
  Receipt,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { checkIsAdmin } from "@/lib/admin.functions";
import { InboxNavLink } from "./admin.index";

export const Route = createFileRoute("/_authenticated/admin/learning-hub")({
  head: () => ({
    meta: [
      { title: "Learning Hub — ChoraNami Admin" },
      {
        name: "description",
        content:
          "Manage ChoraNami's creative learning programmes, lessons, facilitators and learner access.",
      },
      { property: "og:title", content: "Learning Hub — ChoraNami Admin" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LearningHubPage,
});

// Provisional editorial copy, not database content.
const MODULES = [
  {
    n: "01",
    title: "Understand Technology",
    text: "Introduction to technology, digital literacy and understanding how technology works.",
  },
  {
    n: "02",
    title: "Create with Technology",
    text: "Developing creative confidence through digital tools and practical technology projects.",
  },
  {
    n: "03",
    title: "Innovate with AI",
    text: "Exploring artificial intelligence, responsible use and creative problem-solving.",
  },
];

const AREAS = [
  {
    title: "Modules & Lessons",
    text: "Shape the programme sequence and the lessons within each module.",
    Icon: BookOpen,
  },
  {
    title: "Learning Resources",
    text: "Organise guides, materials and files that support each lesson.",
    Icon: FolderOpen,
  },
  {
    title: "Tutor & Reviewer Assignments",
    text: "Assign facilitators to modules and reviewers to lesson content.",
    Icon: UserCheck,
  },
  {
    title: "Learners & Guardian Consent",
    text: "Manage learner records and the guardian consent they depend on.",
    Icon: ShieldCheck,
  },
  {
    title: "Payments & Verification",
    text: "Confirm payment details before learning access is granted.",
    Icon: Receipt,
  },
  {
    title: "Module Access Approvals",
    text: "Review and approve each learner's access to a module.",
    Icon: KeyRound,
  },
];

function LearningHubPage() {
  const checkAdmin = useServerFn(checkIsAdmin);
  const roleQ = useQuery({ queryKey: ["is-admin"], queryFn: () => checkAdmin() });

  if (roleQ.isLoading)
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-orange" />
      </div>
    );
  if (!roleQ.data?.isAdmin)
    return (
      <div className="p-10 text-center">
        Admin access required.{" "}
        <Link to="/admin" className="text-brand-orange underline">
          Go to admin
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen bg-hero-wash text-brand-brown">
      <header className="sticky top-0 z-20 border-b border-border glass-card">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link
            to="/admin"
            className="inline-flex items-center gap-2 font-display text-xl font-black"
          >
            <ArrowLeft className="h-4 w-4" /> ChoraNami · Admin
          </Link>
          <div className="ml-auto flex items-center gap-1 overflow-x-auto">
            <InboxNavLink />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        <section aria-labelledby="hub-title" className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">
            ChoraNami Learning
          </p>
          <h1
            id="hub-title"
            className="mt-3 font-display text-4xl font-semibold tracking-tight sm:text-5xl"
          >
            Learning Hub
          </h1>
          <div className="mt-5 h-px w-16 bg-brand-gold" />
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Manage ChoraNami's creative learning programmes, lessons, facilitators and learner
            access.
          </p>
        </section>

        <section aria-labelledby="programme-title" className="mt-14">
          <h2 id="programme-title" className="font-display text-2xl">
            Programme overview
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Three modules, taken in sequence.</p>
          <ol className="mt-6 grid gap-5 md:grid-cols-3">
            {MODULES.map((m) => (
              <li
                key={m.n}
                className="flex flex-col rounded-lg border border-border bg-card p-6 shadow-card transition-shadow duration-200 hover:shadow-lg"
              >
                <div className="flex items-start justify-between">
                  <span
                    aria-label={`Module ${Number(m.n)}`}
                    className="font-display text-4xl leading-none text-brand-gold"
                  >
                    {m.n}
                  </span>
                  <span className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground">
                    Setup pending
                  </span>
                </div>
                <h3 className="mt-6 font-display text-xl">{m.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{m.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="workspace-title" className="mt-16">
          <h2 id="workspace-title" className="font-display text-2xl">
            Learning management
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These areas are planned and not yet available.
          </p>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {AREAS.map(({ title, text, Icon }) => (
              <li
                key={title}
                aria-disabled="true"
                className="flex cursor-not-allowed gap-4 rounded-lg border border-dashed border-input bg-card/60 p-5"
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0 text-brand-gold" aria-hidden="true" />
                <div>
                  <p className="font-semibold">{title}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                  <p className="mt-3 text-xs font-medium uppercase tracking-wider text-brand-warm">
                    Coming soon
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
