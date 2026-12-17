import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { Check, ArrowRight, Palette, Users, PartyPopper, GraduationCap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectCards } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-cards";
import { SiteLayout } from "@/components/site/Layout";
import { PageHero } from "@/components/site/PageHero";
import { PROGRAMS, programColorClasses } from "@/lib/programs";
import { CLUB_PAGE_FOR_PROGRAM } from "@/lib/clubs";
import { photos } from "@/lib/photos";
import { useSuspenseQuery } from '@tanstack/react-query';
import { programsQuery, mergePrograms } from '@/lib/textile';

const heroKids = photos.schoolClub;
const heroParty = photos.outdoorParty;
const heroCanvas = photos.partyTable;
const heroStudent = photos.miniCanvases;

export const Route = createFileRoute("/programs")({
  loader: ({ context }) => context.queryClient.ensureQueryData(programsQuery),
  head: () => ({
    meta: [
      { title: "Programs — ChoraNami Art Experiences for Kids in Kenya" },
      {
        name: "description",
        content:
          "Explore ChoraNami's programs: School Art Clubs, Homeschool Art Classes, ArTogether team experiences and Party Boom kids' events. Book yours today.",
      },
      { property: "og:title", content: "ChoraNami Programs" },
      {
        property: "og:description",
        content: "School Art Clubs, Homeschool Art Classes, ArTogether and Party Boom — pick the experience that fits.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "/programs" }],
  }),
  component: Programs,
});

const iconMap: Record<string, LucideIcon> = { GraduationCap, Palette, Users, PartyPopper };


function Programs() {
  const { data } = useSuspenseQuery(programsQuery);
  const programmes = mergePrograms(data).filter(p => !p.slug.startsWith('textile-') || (p.slug === 'textile-bead-art' && data.some(r => r.slug === p.slug)));
  return (
    <SiteLayout transparentHeader>
      <PageHero
        kicker="Our Programs"
        title={<>Many ways to <span className="text-gradient-splash">create</span></>}
        subtitle="Structured, joyful and hands-on. Pick the program that fits your school, family, team or event."
        accent="orange"
        image={heroKids}
        ctaPrimary={{ to: "/contact", label: "Book a Program" }}
      >
        <div className="flex flex-wrap justify-center gap-2">
          {programmes.map((p) => (
            <a
              key={p.slug}
              href={`#${p.slug}`}
              className="rounded-md bg-card/90 px-4 py-2 text-sm font-semibold text-brand-brown shadow-card ring-1 ring-border transition hover:bg-card hover:-translate-y-0.5"
            >
              {p.title}
            </a>
          ))}
        </div>
      </PageHero>

      {/* Mobile-only card swiper preview */}
      <section className="mx-auto max-w-md px-4 py-10 md:hidden">
        <Swiper
          modules={[EffectCards, Autoplay]}
          effect="cards"
          grabCursor
          autoplay={{ delay: 3500 }}
          loop
          className="h-72"
        >
          {programmes.map((p) => (
            <SwiperSlide key={p.slug} className="!rounded-lg overflow-hidden">
              <img src={p.image} alt={p.title} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-brand-brown/70 to-transparent" />
              <div className="absolute bottom-0 p-6 text-on-dark">
                <p className="text-xs uppercase tracking-widest text-brand-yellow">{p.badge}</p>
                <h3 className="font-display text-2xl font-medium">{p.title}</h3>
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      </section>

      {/* Program showcase slabs */}
      <section className="mx-auto max-w-7xl space-y-24 px-4 py-16 sm:px-6 md:py-24">
        {programmes.map((p, i) => {
          const Icon = p.Icon;
          void iconMap;
          return (
            <motion.article
              key={p.slug}
              id={p.slug}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.7 }}
              className={`program-slab relative grid gap-10 md:grid-cols-2 md:items-center scroll-mt-32 ${
                i % 2 ? "md:[&>*:first-child]:order-2" : ""
              }`}
            >
              <div className="relative">
                <div className="relative overflow-hidden rounded-lg shadow-splash ring-1 ring-border">
                  <img src={p.image} alt={p.title} className="h-[420px] w-full object-cover transition-transform duration-700 hover:scale-[1.03]" loading="lazy" />
                  <div className={`absolute top-5 left-5 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold uppercase tracking-widest ${programColorClasses[p.color]}`}>
                    {p.badge}
                  </div>
                  {p.comingSoon ? (
                    <div className="absolute top-5 right-5 inline-flex items-center gap-1.5 rounded-full bg-brand-brown px-3 py-1.5 text-xs font-medium uppercase tracking-widest text-on-dark shadow-card ">
                      Coming Soon
                    </div>
                  ) : null}
                </div>
              </div>
              <div>
                <div className={`inline-flex h-14 w-14 items-center justify-center rounded-lg ${programColorClasses[p.color]} shadow-card`}>
                  <Icon className="h-7 w-7" />
                </div>
                <h2 className="mt-4 font-display text-4xl font-medium text-brand-brown md:text-5xl">{p.title}</h2>
                {p.tagline ? (
                  <p className="mt-2 font-display text-lg font-bold text-brand-orange">{p.tagline}</p>
                ) : null}
                <p className="mt-3 text-lg text-foreground/75">{p.description}</p>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 border-b border-border py-3 text-sm">
                      <Check className="mt-0.5 h-4 w-4 flex-none text-brand-turquoise" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap gap-3">
                  {p.slug === "ai-for-teens" ? (
                    <Link to="/learn" className="btn-pill bg-primary text-primary-foreground shadow-glow-orange">
                      {p.cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : p.comingSoon ? (
                    <Link to="/contact" className="btn-pill bg-brand-brown text-on-dark shadow-card">
                      {p.cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <Link
                      to="/contact"
                      search={{ service: p.slug }}
                      className="btn-pill bg-primary text-primary-foreground shadow-glow-orange"
                    >
                      {p.cta} <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                  {CLUB_PAGE_FOR_PROGRAM[p.slug] ? (
                    <Link
                      to="/programmes/$club"
                      params={{ club: CLUB_PAGE_FOR_PROGRAM[p.slug] }}
                      className="btn-pill bg-brand-turquoise text-on-dark shadow-card"
                    >
                      Explore More <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : null}
                  <Link to="/gallery" className="btn-pill bg-card text-brand-brown ring-1 ring-border">
                    See it in action
                  </Link>
                </div>

              </div>
            </motion.article>
          );
        })}
      </section>
    </SiteLayout>
  );
}
