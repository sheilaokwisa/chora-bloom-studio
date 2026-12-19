import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Loader2 } from "lucide-react";
import { checkIsAdmin } from "@/lib/admin.functions";
import { HUB_AREAS } from "@/components/learning-hub/content";
import { InboxNavLink } from "./admin.index";

// Layout route: one administrator check protects every Learning Hub page rendered in <Outlet />.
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
  component: LearningHubLayout,
});

const tabBase =
  "whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground";
const tabActive = { className: "bg-muted text-foreground" };

function LearningHubLayout() {
  const checkAdmin = useServerFn(checkIsAdmin);
  const roleQ = useQuery({ queryKey: ["is-admin"], queryFn: () => checkAdmin() });

  if (roleQ.isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-orange" />
      </div>
    );
  }
  if (!roleQ.data?.isAdmin) {
    return (
      <div className="p-10 text-center">
        Admin access required.{" "}
        <Link to="/admin" className="text-brand-orange underline">
          Go to admin
        </Link>
      </div>
    );
  }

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
        <nav
          aria-label="Learning Hub sections"
          className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2 sm:px-6"
        >
          <Link
            to="/admin/learning-hub"
            activeOptions={{ exact: true }}
            activeProps={tabActive}
            className={tabBase}
          >
            Overview
          </Link>
          {HUB_AREAS.map((a) => (
            <Link key={a.to} to={a.to} activeProps={tabActive} className={tabBase}>
              {a.short}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14">
        <Outlet />
      </main>
    </div>
  );
}
