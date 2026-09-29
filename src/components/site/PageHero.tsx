import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";

type Cta = { to: string; label: string };

/** Quiet page heading: small gold kicker, serif title, one line of subtext. Optional photo on the right. */
export function PageHero({
  kicker,
  title,
  subtitle,
  image,
  align = "left",
  ctaPrimary,
  ctaSecondary,
  children,
}: {
  kicker: string;
  title: ReactNode;
  subtitle?: ReactNode;
  accent?: string;
  image?: string;
  align?: "left" | "center";
  ctaPrimary?: Cta;
  ctaSecondary?: Cta;
  children?: ReactNode;
}) {
  const centered = align === "center" && !image;
  return (
    <section className="border-b border-border bg-muted">
      <div className={`mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 md:py-20 ${image ? "md:grid-cols-2 md:items-center" : ""}`}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}
        >
          <p className="text-sm font-semibold text-brand-gold">{kicker}</p>
          <h1 className="mt-3 font-display text-4xl font-medium leading-tight text-brand-brown md:text-5xl">{title}</h1>
          {subtitle ? <p className="mt-4 text-lg leading-relaxed text-brand-warm">{subtitle}</p> : null}
          {ctaPrimary || ctaSecondary || children ? (
            <div className={`mt-8 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
              {ctaPrimary ? <Link to={ctaPrimary.to} className="btn-pill bg-primary text-primary-foreground">{ctaPrimary.label}</Link> : null}
              {ctaSecondary ? (
                <Link to={ctaSecondary.to} className="btn-pill border border-brand-blue text-brand-blue hover:bg-brand-blue hover:text-white">
                  {ctaSecondary.label}
                </Link>
              ) : null}
              {children}
            </div>
          ) : null}
        </motion.div>
        {image ? (
          <div className="aspect-[4/3] overflow-hidden rounded-lg">
            <img src={image} alt="" className="h-full w-full object-cover" />
          </div>
        ) : null}
      </div>
    </section>
  );
}
