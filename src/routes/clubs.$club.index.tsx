import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { SiteLayout } from "@/components/site/Layout";
import { ActionRow, FaqList, GalleryStrip, Heading, PhotoBox } from "@/components/site/club/ClubBlocks";
import { CLUB_PAGE_BY_SLUG, type ClubPage } from "@/lib/club-pages";
import { programsQuery, textileClub } from '@/lib/textile';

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
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-sm font-semibold text-brand-gold">ChoraNami Clubs</p>
            <h1 className="mt-2 font-display text-4xl font-medium text-brand-brown md:text-5xl">
              {club.name} {club.slug === "ai-teens" ? "" : "Club"}
            </h1>
            {club.comingSoon ? <span className="mt-3 inline-block rounded-md bg-brand-gold/20 px-2 py-1 text-xs font-semibold text-brand-brown">Coming Soon</span> : null}
            <p className="mt-4 text-lg leading-relaxed text-brand-warm">{club.intro}</p>
          </div>
          <PhotoBox photo={club.cover} />
        </div>

        {club.comingSoon ? <NotifyMe /> : <Sections club={club} />}
        <GalleryStrip photos={club.photos} />
        <FaqList faqs={club.faqs} />
        {club.comingSoon ? null : <ActionRow brochureUrl={club.brochureUrl} service={club.slug === 'textile-bead-art' ? club.slug : undefined} />}
      </div>
    </SiteLayout>
  );
}

function Sections({ club }: { club: ClubPage }) {
  return (
    <section className="mt-16">
      <Heading>What we offer</Heading>
      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {club.sections.map((s) => (
          <Link key={s.slug} to="/clubs/$club/$section" params={{ club: club.slug, section: s.slug }} className="group flex flex-col rounded-lg border border-border bg-card p-5 hover:border-brand-gold">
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
      <button type="submit" className="btn-pill bg-primary text-primary-foreground">Notify me</button>
    </form>
  );
}
