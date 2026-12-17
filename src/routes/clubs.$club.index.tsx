import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/Layout";
import { ActionRow, FaqList, GalleryStrip, Heading } from "@/components/site/club/ClubBlocks";
import { CLUB_PAGE_BY_SLUG, type ClubPage } from "@/lib/club-pages";
import { programsQuery, textileClub } from '@/lib/textile';
import { PageHero } from '@/components/site/PageHero';
import { Button } from '@/components/ui/button';

export const Route = createFileRoute("/clubs/$club/")({
  loader: async ({ params, context }) => {
    const club = CLUB_PAGE_BY_SLUG[params.club];
    if (!club) throw notFound();
    const rows = club.slug === 'textile-bead-art' ? await context.queryClient.ensureQueryData(programsQuery) : [];
    if (club.slug === 'textile-bead-art' && !rows.some(r => r.slug === club.slug)) throw notFound();
    return { club: textileClub(club, rows) };
  },
  head: ({ loaderData }) => {
    const c = loaderData?.club;
    if (!c) return { meta: [{ title: "Club not found | ChoraNami" }, { name: "robots", content: "noindex" }] };
    const title = `${c.name} Club | ChoraNami Nairobi`;
    return {
      meta: [
        { title },
        { name: "description", content: c.line },
        { property: "og:title", content: title },
        { property: "og:description", content: c.line },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteLayout><div className="mx-auto max-w-xl px-4 py-24 text-center"><p className="font-display text-2xl text-brand-brown">We couldn't find that club.</p><Link to="/" className="mt-4 inline-block text-brand-blue">Back home</Link></div></SiteLayout>
  ),
  component: ClubIndex,
});

function ClubIndex() {
  const { club } = Route.useLoaderData();
  return (
    <SiteLayout>
      <PageHero kicker="ChoraNami Clubs" title={`${club.name} ${club.slug === 'ai-teens' ? '' : 'Club'}`} subtitle={club.intro} image={club.cover.url}>
        {club.slug === 'ai-teens' ? <Button asChild size="lg"><Link to="/learn">Open the Learning Hub</Link></Button> : club.comingSoon ? <span className="rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">Coming Soon</span> : <Button asChild size="lg"><Link to="/contact" search={{ service: club.slug === 'textile-bead-art' ? club.slug : undefined }}>Book Now</Link></Button>}
      </PageHero>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">

        {club.slug === 'ai-teens' ? <LearningHubEntry /> : club.comingSoon ? <NotifyMe /> : <Sections club={club} />}
        <GalleryStrip photos={club.photos} />
        <FaqList faqs={club.faqs} />
        {club.comingSoon ? null : <ActionRow brochureUrl={club.brochureUrl} service={club.slug === 'textile-bead-art' ? club.slug : undefined} />}
      </div>
    </SiteLayout>
  );
}

const LEARNING_HUB_ENTRIES = [
  { title: "Students", body: "Apply, get your place confirmed, then follow your lessons, assignments and progress in one place.", cta: "Apply as a student" },
  { title: "Tutors", body: "Build modules and lessons, attach materials, and set assignments for your classes.", cta: "Teach with us" },
  { title: "Reviewers", body: "Check tutors' lessons, approve them, or send them back with a clear reason.", cta: "Review lessons" },
];

function LearningHubEntry() {
  return (
    <section aria-labelledby="learning-hub-title" className="mb-16">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-brand-gold">The Learning Hub is open</p>
      <h2 id="learning-hub-title" className="mt-2 font-display text-3xl text-brand-brown sm:text-4xl">Learn, teach and review AI for Teens</h2>
      <p className="mt-3 max-w-2xl text-muted-foreground">Every place is confirmed by an administrator. Choose how you want to take part.</p>
      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {LEARNING_HUB_ENTRIES.map((e) => (
          <article key={e.title} className="flex flex-col rounded-2xl border border-border bg-card p-6 shadow-card transition hover:shadow-lg">
            <h3 className="font-display text-2xl">{e.title}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{e.body}</p>
            <Link to="/learn" className="mt-5 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
              {e.cta} <ArrowRight className="h-4 w-4" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

function Sections({ club }: { club: ClubPage }) {
  return (
    <section className="mt-16">
      <Heading>What we offer</Heading>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {club.sections.map((s) => (
          <Link key={s.slug} to="/clubs/$club/$section" params={{ club: club.slug, section: s.slug }} className="group flex flex-col rounded-lg border border-border border-t-brand-gold bg-card p-6 shadow-card transition-colors hover:border-brand-gold">
            <h3 className="font-display text-lg text-brand-brown">{s.name}</h3>
            <p className="mt-2 flex-1 text-sm text-brand-warm">{s.line}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue">Explore <ArrowRight className="h-4 w-4" /></span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function NotifyMe() {
  const [email, setEmail] = useState("");
  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/.+@.+\..+/.test(email)) return toast.error("Please enter a valid email address.");
    toast.success("Thank you. We'll email you when AI for Teens opens.");
    setEmail("");
  }
  return (
    <form onSubmit={onSubmit} className="mt-12 flex max-w-md gap-2">
      <label htmlFor="notify" className="sr-only">Email address</label>
      <input id="notify" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" className="min-w-0 flex-1 rounded-md border border-border bg-card px-3 py-2.5 text-sm" />
      <Button type="submit" size="lg">Notify me</Button>
    </form>
  );
}
