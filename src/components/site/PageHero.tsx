import { motion } from "framer-motion";
import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";

type Cta = { to: string; label: string };

/** Shared photographic studio cover, or an unframed editorial title band. */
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
    <section className={image ? "studio-hero border-b border-border" : "border-b border-border bg-muted"}>
      {image ? <img src={image} alt="" className="studio-cover" fetchPriority="high" /> : null}
      <div className={`mx-auto max-w-7xl px-4 sm:px-6 ${image ? "hero-content flex items-center" : "py-14 md:py-20"}`}>
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className={centered ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}
        >
          <p className={`studio-kicker ${image ? "text-brand-yellow" : "text-brand-gold"}`}>{kicker}</p>
          <h1 className={`mt-4 font-display text-4xl font-medium leading-tight md:text-5xl ${image ? "text-on-dark" : "text-brand-brown"}`}>{title}</h1>
          {subtitle ? <p className={`mt-5 max-w-xl text-lg leading-relaxed ${image ? "text-on-dark/85" : "text-brand-warm"}`}>{subtitle}</p> : null}
          {ctaPrimary || ctaSecondary || children ? (
            <div className={`mt-8 flex flex-wrap gap-3 ${centered ? "justify-center" : ""}`}>
              {ctaPrimary ? <Button asChild size="lg"><Link to={ctaPrimary.to}>{ctaPrimary.label}</Link></Button> : null}
              {ctaSecondary ? (
                <Button asChild size="lg" variant="outline" className={image ? "border-on-dark/40 bg-transparent text-on-dark hover:bg-on-dark hover:text-brand-brown" : ""}><Link to={ctaSecondary.to}>{ctaSecondary.label}</Link></Button>
              ) : null}
              {children}
            </div>
          ) : null}
        </motion.div>
      </div>
    </section>
  );
}
