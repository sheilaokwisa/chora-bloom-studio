import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ApplyForm } from "@/components/learning-hub/portal/ApplyForm";
import { StudentPortal } from "@/components/learning-hub/portal/StudentPortal";
import { Notice, PortalShell } from "@/components/learning-hub/portal/Shell";
import { Loading, ErrorNote } from "@/components/learning-hub/kit";
import { getMyLearningAccess } from "@/lib/learning-hub.portal.functions";

export const Route = createFileRoute("/_authenticated/learn")({
  head: () => ({
    meta: [
      { title: "Learning Hub — AI for Teens — ChoraNami" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LearnPage,
});

function LearnPage() {
  const fn = useServerFn(getMyLearningAccess);
  const q = useQuery({ queryKey: ["learn-access"], queryFn: () => fn() });
  const [submitted, setSubmitted] = useState(false);

  return (
    <PortalShell eyebrow="AI for Teens" title="Learning Hub">
      {q.isLoading ? <Loading /> : null}
      <ErrorNote error={q.error} />
      {q.data ? (
        <LearnBody
          access={q.data}
          submitted={submitted}
          onSubmitted={() => {
            setSubmitted(true);
            q.refetch();
          }}
        />
      ) : null}
    </PortalShell>
  );
}

type Access = Awaited<ReturnType<ReturnType<typeof useServerFn<typeof getMyLearningAccess>>>>;

function LearnBody({
  access,
  submitted,
  onSubmitted,
}: {
  access: Access;
  submitted: boolean;
  onSubmitted: () => void;
}) {
  if (access.role === "learner" && access.learner) {
    if (access.learner.status === "active" && access.signinOpen) return <StudentPortal />;
    if (access.learner.status === "active" && !access.signinOpen) {
      return (
        <Notice tone="warn" title="Your learner portal opens soon">
          Your place is confirmed. The portal opens when the administrator launches learner sign-in.
        </Notice>
      );
    }
    if (access.learner.status === "pending_consent") {
      return (
        <Notice tone="warn" title="Almost there">
          Your place has been approved. We are waiting for your parent or guardian's consent before
          you can start. Ask your facilitator if you have questions.
        </Notice>
      );
    }
    return (
      <Notice tone="warn" title="Your learner access is paused">
        Please contact the ChoraNami team to restore access.
      </Notice>
    );
  }

  if (access.role === "facilitator") {
    return (
      <Notice tone="good" title="You are on the staff team">
        Open your{" "}
        <Link to="/tutor" className="font-medium text-brand-blue underline">
          tutor workspace
        </Link>{" "}
        to build modules and set assignments.
      </Notice>
    );
  }

  if (access.request?.status === "pending" || submitted) {
    return (
      <Notice tone="warn" title="Your application is with the administrator">
        We will show the decision here as soon as it has been made. You do not need to apply again.
      </Notice>
    );
  }

  return (
    <div className="space-y-8">
      {access.request?.status === "rejected" ? (
        <Notice tone="warn" title="Your last application was not approved">
          <span className="block">Reason: {access.request.decisionReason}</span>
          <span className="mt-2 block">You can send a new application below.</span>
        </Notice>
      ) : null}
      {access.isAdmin ? (
        <p className="text-sm text-muted-foreground">
          You are signed in as an administrator.{" "}
          <Link to="/admin/learning-hub" className="font-medium text-brand-blue underline">
            Open the admin Learning Hub
          </Link>
          .
        </p>
      ) : null}
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">
          Join the programme
        </p>
        <h1 className="mt-2 font-display text-4xl">AI for Teens Learning Hub</h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Apply below. An administrator reviews every application before anyone can learn or teach.
        </p>
      </div>
      <ApplyForm onSubmitted={onSubmitted} />
    </div>
  );
}
