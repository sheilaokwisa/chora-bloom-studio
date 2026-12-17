import type { ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, LogOut } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/** Shared chrome for the learner and tutor portals. */
export function PortalShell({
  children,
  title,
  eyebrow,
}: {
  children: ReactNode;
  title: string;
  eyebrow: string;
}) {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-hero-wash text-brand-brown">
      <header className="sticky top-0 z-20 border-b border-border glass-card">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-4 sm:px-6">
          <Link
            to="/clubs/$club"
            params={{ club: "ai-teens" }}
            className="inline-flex items-center gap-2 font-display text-lg font-black"
          >
            <ArrowLeft className="h-4 w-4" /> ChoraNami
          </Link>
          <span className="hidden text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold sm:inline">
            {eyebrow}
          </span>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <span className="hidden text-muted-foreground sm:inline">{title}</span>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted hover:text-foreground"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate({ to: "/auth" });
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">{children}</main>
    </div>
  );
}

export function Notice({
  tone = "neutral",
  title,
  children,
}: {
  tone?: "neutral" | "warn" | "good";
  title: string;
  children?: ReactNode;
}) {
  const styles = {
    neutral: "border-border bg-card",
    warn: "border-amber-300/70 bg-amber-50/70",
    good: "border-emerald-300/70 bg-emerald-50/70",
  } as const;
  return (
    <section
      className={`mx-auto max-w-2xl rounded-3xl border p-8 text-center shadow-card ${styles[tone]}`}
    >
      <h2 className="font-display text-2xl">{title}</h2>
      {children ? (
        <div className="mt-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
      ) : null}
    </section>
  );
}
