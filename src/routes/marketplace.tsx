import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/site/Layout";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Marketplace | Children's Art by ChoraNami" },
      { name: "description", content: "Paintings, fashion pieces and crochet made by ChoraNami children in Nairobi. Opening soon." },
      { property: "og:title", content: "ChoraNami Marketplace" },
      { property: "og:description", content: "Buy work made by children in our clubs. Opening soon." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <SiteLayout>
      <div className="mx-auto max-w-2xl px-4 py-24 text-center sm:px-6">
        <p className="text-sm font-semibold text-brand-gold">Marketplace</p>
        <h1 className="mt-2 font-display text-4xl font-medium text-brand-brown">Opening soon</h1>
        <p className="mt-4 text-lg text-brand-warm">Soon you'll be able to buy paintings, fashion pieces and crochet made by children in our clubs.</p>
        <Link to="/gallery" className="btn-pill mt-8 border border-brand-blue text-brand-blue">See children's work</Link>
      </div>
    </SiteLayout>
  ),
});
