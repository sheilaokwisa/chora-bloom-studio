import { Link } from "@tanstack/react-router";
import { Download } from "lucide-react";
import { PhotoPlaceholder } from "@/components/site/Placeholder";
import type { Faq, Photo } from "@/lib/club-pages";
import { Button } from "@/components/ui/button";

export function PhotoBox({ photo, className = "aspect-[4/3]" }: { photo: Photo; className?: string }) {
  return (
    <div className={`${className} overflow-hidden rounded-lg`}>
      {photo.url ? (
        <img src={photo.url} alt={photo.label} loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <PhotoPlaceholder label={photo.label} />
      )}
    </div>
  );
}

export function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="studio-heading font-display text-2xl font-medium text-brand-brown md:text-3xl">{children}</h2>;
}

export function GalleryStrip({ photos }: { photos: Photo[] }) {
  if (!photos.length) return null;
  return (
    <section className="mt-16">
      <div className="flex items-end justify-between">
        <Heading>From the gallery</Heading>
        <Link to="/gallery" className="text-sm font-semibold text-brand-blue hover:underline">See all</Link>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        {photos.map((p, i) => <PhotoBox key={i} photo={p} className="aspect-square" />)}
      </div>
    </section>
  );
}

export function FaqList({ faqs }: { faqs: Faq[] }) {
  if (!faqs.length) return null;
  return (
    <section className="mt-16">
      <Heading>Questions parents ask</Heading>
      <div className="mt-6 divide-y divide-border rounded-lg border border-border bg-card">
        {faqs.map((f) => (
          <details key={f.q} className="group p-5">
            <summary className="cursor-pointer font-medium text-brand-brown">{f.q}</summary>
            <p className="mt-2 text-sm leading-relaxed text-brand-warm">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function ActionRow({ brochureUrl, service }: { brochureUrl?: string; service?: string }) {
  return (
    <div className="mt-16 flex flex-wrap items-center gap-3 border-y border-brand-gold/30 py-8">
      <div className="mr-auto">
        <p className="font-display text-xl text-brand-brown">Ready to book?</p>
        <p className="mt-1 text-sm text-brand-warm">Send a request and we will reply with a quote.</p>
      </div>
      {brochureUrl ? (
        <Button asChild variant="outline" size="lg"><a href={brochureUrl} target="_blank" rel="noopener noreferrer">
          <Download className="h-4 w-4" /> Download Brochure
        </a></Button>
      ) : null}
      <Button asChild size="lg"><Link to="/contact" search={{ service }}>Book Now</Link></Button>
    </div>
  );
}
