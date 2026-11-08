import { Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Instagram, Facebook, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import logo from "@/assets/choranami-logo.jpg";
import { nav, site, whatsappLink } from "@/lib/site";

export function Footer() {
  const [email, setEmail] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!/.+@.+\..+/.test(email)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    toast.success("Thank you. We'll email you when new classes open.");
    setEmail("");
  }

  const social = "inline-flex h-9 w-9 items-center justify-center rounded-md border border-on-dark/20 text-on-dark/80 transition-colors hover:border-brand-gold hover:text-brand-yellow";

  return (
    <footer className="mt-16 border-t-4 border-brand-gold bg-brand-brown text-on-dark">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-12">
        <div className="md:col-span-4">
          <Link to="/" className="flex items-center gap-3"><img src={logo} alt="ChoraNami logo" className="h-14 w-14 rounded-md object-cover" /><p className="font-display text-3xl">{site.name}</p></Link>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-on-dark/70">{site.description}</p>
          <div className="mt-6 flex gap-2">
            <a href={site.socials.instagram} aria-label="Instagram" target="_blank" rel="noopener noreferrer" className={social}><Instagram className="h-4 w-4" /></a>
            <a href={site.socials.facebook} aria-label="Facebook" target="_blank" rel="noopener noreferrer" className={social}><Facebook className="h-4 w-4" /></a>
            <a href={whatsappLink()} aria-label="WhatsApp" target="_blank" rel="noopener noreferrer" className={social}><MessageCircle className="h-4 w-4" /></a>
          </div>
        </div>

        <div className="md:col-span-2">
          <h2 className="font-sans text-xs font-semibold  text-brand-yellow">Explore</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            {nav.map((n) => (
              <li key={n.to}><Link to={n.to} className="text-on-dark/75 hover:text-on-dark">{n.label}</Link></li>
            ))}
            <li><Link to="/testimonials" className="text-on-dark/75 hover:text-on-dark">Reviews</Link></li>
            <li><Link to="/faq" className="text-on-dark/75 hover:text-on-dark">FAQ</Link></li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="font-sans text-xs font-semibold  text-brand-yellow">Contact</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-on-dark/75">
            <li><a href={`tel:${site.phoneIntl}`} className="hover:text-on-dark">{site.phone}</a></li>
            <li><a href={`mailto:${site.email}`} className="hover:text-on-dark">{site.email}</a></li>
            <li>{site.address}</li>
          </ul>
        </div>

        <div className="md:col-span-3">
          <h2 className="font-sans text-xs font-semibold  text-brand-yellow">Newsletter</h2>
          <p className="mt-4 text-sm text-on-dark/75">One email a month with new class dates and a simple art activity to try at home.</p>
          <form onSubmit={onSubmit} className="mt-4 flex gap-2">
            <label htmlFor="footer-email" className="sr-only">Email address</label>
            <input
              id="footer-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@email.com"
              className="min-w-0 flex-1 rounded-md border border-on-dark/25 bg-transparent px-3 py-2.5 text-sm text-on-dark placeholder:text-on-dark/45 focus:border-brand-gold focus:outline-none"
            />
            <Button type="submit" className="h-auto px-4">Join</Button>
          </form>
        </div>
      </div>

      <div className="border-t border-on-dark/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-on-dark/55 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>Creative Education for Young Minds</p>
        </div>
      </div>
    </footer>
  );
}
