import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { useState, type ReactNode } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";

import { SiteLayout } from "@/components/site/Layout";
import { PhotoPlaceholder } from "@/components/site/Placeholder";
import { photos, galleryPhotos } from "@/lib/photos";
import { PROGRAMS } from "@/lib/programs";
import { CLUB_PAGE_FOR_PROGRAM } from "@/lib/clubs";
import { listTestimonials } from "@/lib/data.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ChoraNami | Art Classes for Children in Nairobi" },
      {
        name: "description",
        content:
          "Weekly school art clubs, homeschool art classes, group painting events and art birthday parties in Nairobi. All materials provided.",
      },
      { property: "og:title", content: "ChoraNami | Creative Education for Young Minds" },
      {
        property: "og:description",
        content: "Art clubs, homeschool classes, ArTogether group painting and Party Boom birthday parties across Nairobi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/" }],
  }),
  component: Home,
});

const MAIN_PROGRAMS: { slug: string; title: string; line: string; image?: string; placeholder: string }[] = [
  {
    slug: "school-art-clubs",
    title: "School Art Clubs",
    line: "A weekly one-hour class at your school. We bring every paint, brush and apron.",
    image: photos.schoolClub,
    placeholder: "School Art Club, group at work",
  },
  {
    slug: "homeschool-art-classes",
    title: "Homeschool Art Classes",
    line: "Small groups working through drawing, colour and painting, one term at a time.",
    image: photos.workshopTable,
    placeholder: "Homeschool class, children at the table",
  },
  {
    slug: "artogether",
    title: "ArTogether",
    line: "A guided painting session for 50 or more people. Everyone leaves with a finished canvas.",
    placeholder: "ArTogether, large group painting",
  },
  {
    slug: "party-boom",
    title: "Party Boom",
    line: "We set up painting stations at your party and run two hours of art with the guests.",
    image: photos.partyTable,
    placeholder: "Party Boom, table set for painting",
  },
];

const TRUST = [
  { n: "30+", label: "Schools we have worked with" },
  { n: "1,200+", label: "Children taught" },
  { n: "5", label: "Years running" },
];

function Home() {
  return (
    <SiteLayout>
      <Hero />
      <TrustBar />
      <WhatWeDo />
      <GalleryPreview />
      <Testimonials />
      <ClosingCta />
    </SiteLayout>
  );
}

function Reveal({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function SectionTitle({ kicker, title, sub }: { kicker: string; title: string; sub?: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-sm font-semibold text-brand-gold">{kicker}</p>
      <h2 className="mt-2 font-display text-3xl font-medium text-brand-brown md:text-4xl">{title}</h2>
      {sub ? <p className="mt-3 leading-relaxed text-brand-warm">{sub}</p> : null}
    </div>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-12 md:items-center md:pt-16">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="md:col-span-5"
      >
        <p className="text-sm font-semibold text-brand-gold">Art classes in Nairobi</p>
        <h1 className="mt-3 font-display text-4xl font-medium leading-[1.1] text-brand-brown sm:text-5xl lg:text-6xl">
          Creative Education for Young Minds
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-brand-warm">
          We teach children to draw and paint at school, at home and at parties, and we bring all the materials with us.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/contact" className="btn-pill bg-primary text-primary-foreground">Book a Program</Link>
          <Link to="/gallery" className="btn-pill border border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white">
            See children's work
          </Link>
        </div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.1 }}
        className="aspect-[4/3] overflow-hidden rounded-lg md:col-span-7"
      >
        <img src={photos.schoolClub} alt="Easels and paint set out for a ChoraNami school art club" className="h-full w-full object-cover" />
      </motion.div>
    </section>
  );
}

function TrustBar() {
  return (
    <section className="border-y border-border bg-muted">
      <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-border px-4 sm:grid-cols-3 sm:divide-x sm:divide-y-0 sm:px-6">
        {TRUST.map((t) => (
          <div key={t.label} className="py-8 text-center">
            <p className="font-display text-3xl text-brand-brown">{t.n}</p>
            <p className="mt-1 text-sm text-brand-warm">{t.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function WhatWeDo() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6">
      <Reveal>
        <SectionTitle
          kicker="What we do"
          title="Four ways to paint with us"
          sub="Every session is led by a trained art teacher. Prices depend on group size and location, so ask us for a quote."
        />
      </Reveal>
      <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {MAIN_PROGRAMS.map((p) => {
          const club = CLUB_PAGE_FOR_PROGRAM[p.slug];
          const exists = PROGRAMS.some((x) => x.slug === p.slug);
          return (
            <Reveal key={p.slug}>
              <article className="group flex h-full flex-col overflow-hidden rounded-lg border border-border bg-card">
                <div className="aspect-[4/3] overflow-hidden">
                  {p.image ? (
                    <img src={p.image} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                  ) : (
                    <PhotoPlaceholder label={p.placeholder} />
                  )}
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-display text-xl text-brand-brown">{p.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-brand-warm">{p.line}</p>
                  {club ? (
                    <Link to="/programmes/$club" params={{ club }} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
                      Learn more <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link to="/programs" hash={exists ? p.slug : undefined} className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
                      Learn more <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </section>
  );
}

function GalleryPreview() {
  const items = galleryPhotos.slice(0, 6);
  return (
    <section className="bg-muted py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle kicker="From our classes" title="What the children made" />
          <Link to="/gallery" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue hover:underline">
            View the full gallery <ArrowRight className="h-4 w-4" />
          </Link>
        </Reveal>
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3">
          {items.map((g) => (
            <figure key={g.url} className="overflow-hidden rounded-lg bg-card">
              <img src={g.url} alt={g.title} loading="lazy" className="aspect-square w-full object-cover" />
              <figcaption className="px-3 py-2 text-xs text-brand-warm">{g.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const fetchT = useServerFn(listTestimonials);
  const { data } = useQuery({ queryKey: ["testimonials"], queryFn: () => fetchT() });
  const [i, setI] = useState(0);
  const list = data ?? [];
  if (list.length === 0) return null;
  const t = list[i % list.length];
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
      <p className="text-sm font-semibold text-brand-gold">What parents and teachers say</p>
      <motion.blockquote key={t.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="mt-6">
        <p className="font-display text-2xl leading-snug text-brand-brown md:text-3xl">“{t.quote}”</p>
        <footer className="mt-5 text-sm text-brand-warm">
          <span className="font-semibold text-brand-brown">{t.name}</span>
          {t.role ? `, ${t.role}` : ""}
        </footer>
      </motion.blockquote>
      {list.length > 1 ? (
        <div className="mt-8 flex items-center justify-center gap-3">
          <button type="button" aria-label="Previous review" onClick={() => setI((v) => (v - 1 + list.length) % list.length)} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border hover:border-brand-brown">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-xs text-muted-foreground">{(i % list.length) + 1} / {list.length}</span>
          <button type="button" aria-label="Next review" onClick={() => setI((v) => (v + 1) % list.length)} className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border hover:border-brand-brown">
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

function ClosingCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="rounded-lg bg-muted px-6 py-14 text-center md:px-16">
        <div className="mx-auto h-px w-12 bg-brand-gold" />
        <h2 className="mt-6 font-display text-3xl font-medium text-brand-brown md:text-4xl">Tell us about your school, class or party</h2>
        <p className="mx-auto mt-3 max-w-xl text-brand-warm">
          Send us a few details and we will reply within one working day with dates and a quote.
        </p>
        <Link to="/contact" className="btn-pill mt-8 bg-primary text-primary-foreground">Request a quote</Link>
      </div>
    </section>
  );
}
