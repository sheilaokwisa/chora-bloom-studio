import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { SiteLayout } from "@/components/site/Layout";
import { ActionRow, FaqList, GalleryStrip, Heading } from "@/components/site/club/ClubBlocks";
import { CLUB_PAGE_BY_SLUG } from "@/lib/club-pages";
import { programsQuery, textileClub } from '@/lib/textile';

function find(club: string, section: string) {
  const c = CLUB_PAGE_BY_SLUG[club];
  const s = c?.sections.find((x) => x.slug === section);
  return c && s ? { c, s } : null;
}

export const Route = createFileRoute("/clubs/$club/$section")({
  loader: async ({ params, context }) => {
    const found = find(params.club, params.section);
    if (!found) throw notFound();
    const rows = params.club === 'textile-bead-art' ? await context.queryClient.ensureQueryData(programsQuery) : [];
    const c = textileClub(found.c, rows);
    const s = c.sections.find(s => s.slug === params.section);
    if (!s) throw notFound();
    return { c, s };
  },
  head: ({ loaderData }) => {
    const f = loaderData;
    if (!f) return { meta: [{ title: "Not found | ChoraNami" }, { name: "robots", content: "noindex" }] };
    const title = `${f.s.name} | ChoraNami ${f.c.name} Club`;
    return {
      meta: [
        { title },
        { name: "description", content: f.s.line },
        { property: "og:title", content: title },
        { property: "og:description", content: f.s.line },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  notFoundComponent: () => (
    <SiteLayout><div className="mx-auto max-w-xl px-4 py-24 text-center"><p className="font-display text-2xl text-brand-brown">We couldn't find that page.</p><Link to="/" className="mt-4 inline-block text-brand-blue">Back home</Link></div></SiteLayout>
  ),
  component: SectionPage,
});

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-4 space-y-2">
      {items.map((i) => (
        <li key={i} className="flex gap-2 text-brand-warm"><Check className="mt-1 h-4 w-4 shrink-0 text-brand-gold" />{i}</li>
      ))}
    </ul>
  );
}

function SectionPage() {
  const { c, s } = Route.useLoaderData();
  return (
    <SiteLayout>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <Link to="/clubs/$club" params={{ club: c.slug }} className="text-sm text-brand-blue hover:underline">{c.name} Club</Link>
        <h1 className="mt-2 font-display text-4xl font-medium text-brand-brown md:text-5xl">{s.name}</h1>
        <p className="mt-4 max-w-2xl text-lg text-brand-warm">{s.line}</p>

        <div className="club-details mt-12 grid gap-10 md:grid-cols-2">
          <section><Heading>Who it is for</Heading><p className="mt-4 text-brand-warm">{s.whoFor}</p></section>
          <section><Heading>What children do</Heading><List items={s.whatTheyDo} /></section>
          <section>
            <Heading>A typical session</Heading>
            <ol className="mt-4 space-y-3">
              {s.session.map((step, i) => (
                <li key={step} className="flex gap-3 text-brand-warm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-gold/20 text-xs font-semibold text-brand-brown">{i + 1}</span>{step}
                </li>
              ))}
            </ol>
          </section>
          <section><Heading>What is included</Heading><List items={s.included} /></section>
        </div>

        <dl className="mt-12 grid gap-4 rounded-lg border border-border bg-card p-6 sm:grid-cols-4">
          {s.logistics.map((l) => (
            <div key={l.label}><dt className="text-xs font-semibold text-brand-gold">{l.label}</dt><dd className="mt-1 text-sm text-brand-brown">{l.value}</dd></div>
          ))}
          <div><dt className="text-xs font-semibold text-brand-gold">Price</dt><dd className="mt-1"><Link to="/contact" search={{ service: s.programSlug }} className="text-sm font-semibold text-brand-blue hover:underline">Request a quote</Link></dd></div>
        </dl>

        <GalleryStrip photos={s.photos} />
        <FaqList faqs={s.faqs} />
        <ActionRow brochureUrl={s.brochureUrl} service={s.programSlug} />
      </div>
    </SiteLayout>
  );
}
