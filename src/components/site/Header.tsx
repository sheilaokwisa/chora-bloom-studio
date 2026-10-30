import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import logoAsset from "@/assets/choranami-logo.jpg.asset.json";
import { clubNav, nav, site } from "@/lib/site";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function Header() {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b bg-background transition-colors",
        scrolled ? "border-border" : "border-transparent",
      )}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <img src={logoAsset.url} alt={`${site.name} logo`} className="h-10 w-10 rounded-md object-cover" />
          <span className="font-display text-xl font-semibold text-brand-brown">{site.name}</span>
        </Link>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main">
          <div className="group relative">
            <button type="button" className="inline-flex items-center gap-1 py-1 text-sm font-medium text-brand-warm hover:text-brand-brown">
              Clubs <ChevronDown className="h-4 w-4" />
            </button>
            <div className="invisible absolute left-0 top-full z-50 w-48 rounded-md border border-border bg-background py-2 opacity-0 shadow-card transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
              {clubNav.map((c) => (
                <Link key={c.club} to="/clubs/$club" params={{ club: c.club }} className="block px-4 py-2 text-sm text-brand-warm hover:bg-muted hover:text-brand-brown">
                  {c.label}
                </Link>
              ))}
            </div>
          </div>
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="border-b-2 border-transparent py-1 text-sm font-medium text-brand-warm transition-colors hover:text-brand-brown"
              activeProps={{ className: "!border-brand-gold !text-brand-brown" }}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-4 lg:flex">
          <Button asChild variant="link" className="px-0 text-brand-blue"><Link to="/auth">Guardian Sign Up</Link></Button>
          <Link to="/contact" className="btn-pill bg-primary text-primary-foreground">Book Now</Link>
        </div>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border text-brand-brown lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <nav className="border-t border-border bg-background px-4 pb-4 lg:hidden" aria-label="Mobile">
          <p className="pt-3 text-xs font-semibold text-brand-gold">Clubs</p>
          {clubNav.map((c) => (
            <Link key={c.club} to="/clubs/$club" params={{ club: c.club }} onClick={() => setOpen(false)} className="block border-b border-border py-3 pl-3 text-base font-medium text-brand-warm">
              {c.label}
            </Link>
          ))}
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className="block border-b border-border py-3 text-base font-medium text-brand-warm"
              activeProps={{ className: "!text-brand-brown" }}
            >
              {item.label}
            </Link>
          ))}
          <Button asChild variant="link" className="mt-3 px-0 text-brand-blue"><Link to="/auth" onClick={() => setOpen(false)}>Guardian Sign Up</Link></Button>
          <Link to="/contact" onClick={() => setOpen(false)} className="btn-pill mt-4 w-full bg-primary text-primary-foreground">
            Book Now
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
