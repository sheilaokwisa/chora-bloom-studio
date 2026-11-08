import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Search, ShoppingCart, Trash2 } from "lucide-react";
import { SiteLayout } from "@/components/site/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { getShop, placeShopOrder, type ShopProduct, type ShopVariant } from "@/lib/shop.functions";
import { buildWhatsAppMessage, kes, whatsAppUrl } from "@/lib/shop";
import { MarketError } from "@/components/marketplace/shared";
import logo from "@/assets/choranami-logo.jpg";
import artImg from "@/assets/club-art-hero.jpg";
import crochetImg from "@/assets/club-crochet-hero.jpg";
import fashionImg from "@/assets/club-fashion-hero.jpg";
import aiImg from "@/assets/club-ai-hero.jpg";
import textileImg from '@/assets/textile-bead-art.jpg';

const shopQuery = queryOptions({ queryKey: ["shop"], queryFn: () => getShop() });
const fallbackImg: Record<string, string> = { "art-pottery": artImg, "crochet-corner": crochetImg, "fashion-essentials": fashionImg, "ai-for-teens": aiImg, 'textile-bead-art': textileImg };

export const Route = createFileRoute("/shop")({
  head: () => ({ meta: [
    { title: "Shop With Us | ChoraNami Creative Store" },
    { name: "description", content: "Art supplies, crochet tools and original ChoraNami books. Order through WhatsApp." },
    { property: "og:title", content: "Shop With Us | ChoraNami Creative Store" },
    { property: "og:description", content: "Imagine it. Find it. Create it. Creative supplies from ChoraNami." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  loader: ({ context }) => context.queryClient.ensureQueryData(shopQuery),
  errorComponent: MarketError,
  component: ShopPage,
});

type CartItem = { product_id: string; variant_id: string | null; quantity: number };
const CART_KEY = "choranami-cart";

function ShopPage() {
  const { data } = useSuspenseQuery(shopQuery);
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<ShopProduct | null>(null);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  useEffect(() => { try { setCart(JSON.parse(localStorage.getItem(CART_KEY) || "[]")); } catch { /* ignore */ } }, []);
  const save = (c: CartItem[]) => { setCart(c); localStorage.setItem(CART_KEY, JSON.stringify(c)); };

  const catById = useMemo(() => Object.fromEntries(data.categories.map((c) => [c.id, c])), [data.categories]);
  const variantsOf = (id: string) => data.variants.filter((v) => v.product_id === id);
  const products = data.products.filter((p) => catById[p.category_id]?.status === "available"
    && (cat === "all" || catById[p.category_id]?.slug === cat)
    && (!q || `${p.name} ${p.description ?? ""}`.toLowerCase().includes(q.toLowerCase())));
  const comingSoon = data.categories.filter((c) => c.status === "coming_soon" && (cat === "all" || c.slug === cat));

  const lines = cart.map((i) => {
    const p = data.products.find((x) => x.id === i.product_id); const v = data.variants.find((x) => x.id === i.variant_id);
    if (!p || p.price == null) return null;
    const unit = Number(p.price) + Number(v?.price_adjustment ?? 0);
    return { ...i, p, v, unit, subtotal: unit * i.quantity };
  }).filter(Boolean) as Array<CartItem & { p: ShopProduct; v?: ShopVariant; unit: number; subtotal: number }>;
  const total = lines.reduce((s, l) => s + l.subtotal, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);

  function add(product_id: string, variant_id: string | null, quantity: number) {
    const ex = cart.find((c) => c.product_id === product_id && c.variant_id === variant_id);
    save(ex ? cart.map((c) => (c === ex ? { ...c, quantity: c.quantity + quantity } : c)) : [...cart, { product_id, variant_id, quantity }]);
  }
  const setQty = (i: CartItem, n: number) => save(n <= 0 ? cart.filter((c) => c !== i) : cart.map((c) => (c === i ? { ...c, quantity: n } : c)));

  return (
    <SiteLayout>
      <section className="border-b border-brand-gold/30 bg-muted">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-4 px-4 py-14 text-center">
          <img src={logo} alt="ChoraNami logo" className="h-16 w-16 rounded-md object-cover ring-1 ring-border" />
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-gold">Shop With Us</p>
          <h1 className="font-display text-4xl text-brand-brown md:text-5xl">ChoraNami Creative Store</h1>
          <p className="font-display text-xl italic text-brand-warm">Imagine it. Find it. Create it.</p>
          <p className="max-w-2xl text-brand-warm">Welcome to the ChoraNami Creative Store! Explore creative supplies, tools and resources to support your next project. Whether you're painting, drawing or crocheting, find what you need to bring your imagination to life.</p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8 flex flex-wrap items-center gap-3 border-b border-border pb-6">
          <div className="flex flex-wrap gap-2">
            <Button variant={cat === "all" ? "default" : "outline"} size="sm" onClick={() => setCat("all")}>All</Button>
            {data.categories.map((c) => <Button key={c.id} variant={cat === c.slug ? "default" : "outline"} size="sm" onClick={() => setCat(c.slug)}>{c.name}{c.status === "coming_soon" ? " · Soon" : ""}</Button>)}
          </div>
          <div className="relative ml-auto w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input aria-label="Search products" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <Button variant="outline" onClick={() => setCartOpen(true)}><ShoppingCart className="mr-2 h-4 w-4" />Cart ({count})</Button>
        </div>

        {products.length ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const c = catById[p.category_id];
              return (
                <article key={p.id} className={`flex flex-col overflow-hidden rounded-lg border bg-card ${p.is_original ? "border-brand-gold ring-1 ring-brand-gold" : "border-border"}`}>
                  <button type="button" onClick={() => setOpen(p)} className="text-left">
                    {p.image_url ? <img src={p.image_url} alt={p.name} className="aspect-[4/3] w-full object-cover" loading="lazy" />
                      : <div className="flex aspect-[4/3] items-center justify-center bg-muted px-4 text-center text-sm text-muted-foreground">Photo coming: {p.name}</div>}
                  </button>
                  <div className="flex flex-1 flex-col gap-2 p-6">
                    <p className="text-xs uppercase tracking-wide text-muted-foreground">{c?.name}</p>
                    {p.is_original && <span className="w-fit rounded-md bg-brand-gold px-2 py-0.5 text-xs font-semibold text-brand-brown">Original ChoraNami product</span>}
                    <h2 className="font-display text-xl text-brand-brown">{p.name}</h2>
                    <p className="text-sm text-brand-warm">{p.description}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                      <span className="font-semibold">{p.price != null ? kes(p.price) : "Price coming soon"}</span>
                      <Availability p={p} />
                    </div>
                    <Button variant="outline" onClick={() => setOpen(p)}>View & add to cart</Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : !comingSoon.length && <p className="py-12 text-center text-muted-foreground">No products match your search.</p>}

        {comingSoon.length > 0 && (
          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {comingSoon.map((c) => (
              <article key={c.id} className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="relative">
                  <img src={c.image_url || fallbackImg[c.slug] || artImg} alt={c.name} className="aspect-[16/9] w-full object-cover" loading="lazy" />
                  <span className="absolute left-3 top-3 rounded-md bg-primary px-3 py-1 text-sm font-semibold text-primary-foreground">Coming Soon</span>
                </div>
                <div className="p-5"><h2 className="font-display text-2xl text-brand-brown">{c.name}</h2><p className="mt-2 text-brand-warm">{c.coming_soon_message || c.description}</p></div>
              </article>
            ))}
          </div>
        )}
      </section>

      {open && <ProductDialog p={open} variants={variantsOf(open.id)} onClose={() => setOpen(null)} onAdd={(v, n) => { add(open.id, v, n); setOpen(null); setCartOpen(true); }} />}
      <CartDialog open={cartOpen} onClose={() => setCartOpen(false)} lines={lines} total={total} setQty={setQty} clear={() => save([])} />
    </SiteLayout>
  );
}

function Availability({ p }: { p: ShopProduct }) {
  const label = p.availability_status === "out_of_stock" || (p.stock_quantity <= 0 && p.availability_status === "available") ? "Out of stock" : p.availability_status === "coming_soon" ? "Coming soon" : `In stock (${p.stock_quantity})`;
  return <span className="text-xs text-muted-foreground">{label}</span>;
}
const canBuy = (p: ShopProduct) => p.availability_status === "available" && p.price != null;

function ProductDialog({ p, variants, onClose, onAdd }: { p: ShopProduct; variants: ShopVariant[]; onClose: () => void; onAdd: (v: string | null, n: number) => void }) {
  const [v, setV] = useState<string | null>(variants[0]?.id ?? null);
  const [n, setN] = useState(1);
  const sel = variants.find((x) => x.id === v);
  const stock = sel ? sel.stock_quantity : p.stock_quantity;
  const unit = p.price != null ? Number(p.price) + Number(sel?.price_adjustment ?? 0) : null;
  const ok = canBuy(p) && stock > 0;
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">{p.name}</DialogTitle></DialogHeader>
        {p.image_url ? <img src={p.image_url} alt={p.name} className="aspect-[4/3] w-full rounded-md object-cover" /> : <div className="flex aspect-[4/3] items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">Photo coming: {p.name}</div>}
        <p className="text-brand-warm">{p.description}</p>
        {variants.length > 0 && (
          <label className="text-sm">Option
            <select value={v ?? ""} onChange={(e) => setV(e.target.value)} className="mt-1 w-full rounded-md border border-input bg-background p-2">
              {variants.map((x) => <option key={x.id} value={x.id}>{x.variant_name}: {x.variant_value}{Number(x.price_adjustment) ? ` (${Number(x.price_adjustment) > 0 ? "+" : ""}${kes(x.price_adjustment)})` : ""}{x.stock_quantity <= 0 ? " – out of stock" : ""}</option>)}
            </select>
          </label>
        )}
        <p className="font-semibold">{unit != null ? kes(unit) : "Price coming soon"} <span className="text-sm font-normal text-muted-foreground">· {ok ? `${stock} in stock` : "Not available to order yet"}</span></p>
        <div className="flex items-center gap-3">
          <Button variant="outline" size="icon" aria-label="Decrease quantity" onClick={() => setN(Math.max(1, n - 1))}><Minus className="h-4 w-4" /></Button>
          <span aria-live="polite" className="w-8 text-center">{n}</span>
          <Button variant="outline" size="icon" aria-label="Increase quantity" onClick={() => setN(Math.min(stock || 1, n + 1))}><Plus className="h-4 w-4" /></Button>
          <Button className="ml-auto" disabled={!ok} onClick={() => onAdd(v, n)}>Add to Cart</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CartDialog({ open, onClose, lines, total, setQty, clear }: { open: boolean; onClose: () => void; lines: Array<CartItem & { p: ShopProduct; v?: ShopVariant; unit: number; subtotal: number }>; total: number; setQty: (i: CartItem, n: number) => void; clear: () => void }) {
  const place = useServerFn(placeShopOrder);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ order_number: string; url: string } | null>(null);
  async function checkout(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const name = String(f.get("name")), phone = String(f.get("phone")), email = String(f.get("email") || "");
    try {
      const r = await place({ data: { customer_name: name, customer_phone: phone, customer_email: email, notes: String(f.get("notes") || ""), items: lines.map((l) => ({ product_id: l.product_id, variant_id: l.variant_id, quantity: l.quantity })) } });
      const url = whatsAppUrl(buildWhatsAppMessage({ order_number: r.order_number, lines: r.lines, total: r.total, name, phone, email }));
      setDone({ order_number: r.order_number, url }); clear();
      window.open(url, "_blank", "noopener");
    } catch (e) { setErr(e instanceof Error ? e.message : "Could not place the order."); } finally { setBusy(false); }
  }
  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); setDone(null); } }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader><DialogTitle className="font-display text-2xl">Your cart</DialogTitle></DialogHeader>
        {done ? (
          <div className="space-y-3">
            <p>Thank you. Your order <strong>{done.order_number}</strong> has been saved.</p>
            <p className="text-sm text-brand-warm">Send the WhatsApp message so we can confirm availability and how to pay. Your order is not paid until ChoraNami confirms receipt of payment.</p>
            <Button asChild><a href={done.url} target="_blank" rel="noopener noreferrer">Open WhatsApp</a></Button>
          </div>
        ) : !lines.length ? <p className="text-muted-foreground">Your cart is empty.</p> : (
          <>
            <ul className="divide-y divide-border">
              {lines.map((l) => (
                <li key={`${l.product_id}-${l.variant_id}`} className="flex items-center gap-2 py-3">
                  <div className="flex-1"><p className="font-medium">{l.p.name}</p>{l.v && <p className="text-xs text-muted-foreground">{l.v.variant_name}: {l.v.variant_value}</p>}<p className="text-sm">{kes(l.unit)} each</p></div>
                  <Button variant="outline" size="icon" aria-label="Decrease" onClick={() => setQty(l, l.quantity - 1)}><Minus className="h-3 w-3" /></Button>
                  <span className="w-6 text-center">{l.quantity}</span>
                  <Button variant="outline" size="icon" aria-label="Increase" onClick={() => setQty(l, l.quantity + 1)}><Plus className="h-3 w-3" /></Button>
                  <Button variant="ghost" size="icon" aria-label={`Remove ${l.p.name}`} onClick={() => setQty(l, 0)}><Trash2 className="h-4 w-4" /></Button>
                </li>
              ))}
            </ul>
            <p className="text-right text-lg font-semibold">Total: {kes(total)}</p>
            <form onSubmit={checkout} className="space-y-3">
              <Input name="name" required minLength={2} maxLength={100} placeholder="Your name" aria-label="Your name" />
              <Input name="phone" required minLength={9} maxLength={20} pattern="[+\d\s\-]+" placeholder="Phone number" aria-label="Phone number" />
              <Input name="email" type="email" maxLength={150} placeholder="Email (optional)" aria-label="Email" />
              <Input name="notes" maxLength={500} placeholder="Delivery or collection notes (optional)" aria-label="Notes" />
              {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
              <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving order…" : "Order via WhatsApp"}</Button>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
