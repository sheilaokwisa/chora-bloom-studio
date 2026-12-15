import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Fragment, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MarketError, marketHead } from "@/components/marketplace/shared";
import { adminShop, deleteShopProduct, saveShopCategory, saveShopProduct, saveShopVariant, updateShopOrder, type ShopCategory, type ShopProduct } from "@/lib/shop.functions";
import { SHOP_ORDER_STATUSES, SHOP_PAYMENT_STATUSES, kes, shopLabel } from "@/lib/shop";

const q = queryOptions({ queryKey: ["shop-admin"], queryFn: () => adminShop() });
export const Route = createFileRoute("/_authenticated/admin/shop")({
  head: () => marketHead("Shop management", "Manage ChoraNami Creative Store products, categories and orders."),
  loader: ({ context }) => context.queryClient.ensureQueryData(q),
  errorComponent: MarketError,
  component: Page,
});

const sel = "rounded-md border border-input bg-background p-2 text-sm";
const slugify = (s: string) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

async function uploadImage(file: File | null): Promise<string | null> {
  if (!file || !file.size) return null;
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 10 * 1024 * 1024) throw new Error("Choose JPG, PNG or WebP up to 10MB.");
  const path = `shop/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
  const { error } = await supabase.storage.from("marketplace").upload(path, file);
  if (error) throw error;
  return `/api/public/shop-image/${encodeURIComponent(path)}`;
}

function Page() {
  const { data } = useSuspenseQuery(q);
  const router = useRouter();
  const [tab, setTab] = useState<"products" | "categories" | "orders">("products");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [editP, setEditP] = useState<ShopProduct | "new" | null>(null);
  const [editC, setEditC] = useState<ShopCategory | "new" | null>(null);
  const [openOrder, setOpenOrder] = useState<string | null>(null);
  const saveP = useServerFn(saveShopProduct), delP = useServerFn(deleteShopProduct), saveC = useServerFn(saveShopCategory), saveV = useServerFn(saveShopVariant), upd = useServerFn(updateShopOrder);
  async function act(fn: () => Promise<unknown>) {
    setBusy(true); setNotice("");
    try { await fn(); await router.options.context.queryClient.invalidateQueries({ queryKey: ["shop-admin"] }); await router.options.context.queryClient.invalidateQueries({ queryKey: ["shop"] }); setNotice("Saved."); }
    catch (e) { setNotice(e instanceof Error ? e.message : "Update failed."); } finally { setBusy(false); }
  }
  const s = data.stats;
  const catName = (id: string) => data.categories.find((c) => c.id === id)?.name ?? "";

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 text-brand-brown">
      <nav className="flex flex-wrap gap-5 text-brand-blue"><Link to="/admin">Admin overview</Link><Link to="/admin/inbox">Inbox</Link><Link to="/admin/marketplace">Marketplace</Link><Link to="/admin/learning-hub">Learning Hub</Link><Link to="/shop">View shop</Link></nav>
      <h1 className="font-display text-3xl">Shop management</h1>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:grid-cols-7">
        {([["Total products", s.totalProducts], ["Active products", s.activeProducts], ["Out of stock", s.outOfStock], ["Total orders", s.totalOrders], ["New orders", s.newOrders], ["Completed", s.completedOrders], ["Paid sales", kes(s.paidSales)]] as const).map(([l, v]) => (
          <div key={l} className="rounded-lg border border-border bg-card p-4"><p className="text-xs text-muted-foreground">{l}</p><p className="font-display text-2xl">{v}</p></div>
        ))}
      </div>
      <div className="flex gap-2">{(["products", "categories", "orders"] as const).map((t) => <Button key={t} variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)}>{shopLabel(t)}</Button>)}</div>
      <p role="status" className="text-sm">{notice}</p>

      {tab === "products" && (
        <section className="space-y-4">
          <Button onClick={() => setEditP("new")}>Add product</Button>
          {editP && (
            <form className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const cur = editP === "new" ? null : editP; void act(async () => {
              const img = (await uploadImage(f.get("photo") as File)) ?? (String(f.get("image_url") || "") || null);
              const name = String(f.get("name")); const price = String(f.get("price"));
              await saveP({ data: { id: cur?.id, category_id: String(f.get("category")), name, slug: slugify(String(f.get("slug") || name)), description: String(f.get("description") || "") || null, price: price === "" ? null : Number(price), image_url: img, stock_quantity: Number(f.get("stock") || 0), availability_status: f.get("availability") as "available", is_active: f.get("active") === "on", is_featured: f.get("featured") === "on", is_original: f.get("original") === "on" } });
              setEditP(null);
            }); }}>
              {(() => { const p = editP === "new" ? null : editP; return <>
                <Input name="name" required defaultValue={p?.name} placeholder="Product name" aria-label="Product name" />
                <Input name="slug" defaultValue={p?.slug} placeholder="Web address name (auto)" aria-label="Slug" />
                <select name="category" defaultValue={p?.category_id ?? data.categories[0]?.id} className={sel} aria-label="Category">{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
                <Input name="price" type="number" min={0} step="0.01" defaultValue={p?.price ?? ""} placeholder="Price in KES (blank = not set)" aria-label="Price" />
                <Input name="stock" type="number" min={0} defaultValue={p?.stock_quantity ?? 0} aria-label="Stock quantity" />
                <select name="availability" defaultValue={p?.availability_status ?? "available"} className={sel} aria-label="Availability"><option value="available">Available</option><option value="out_of_stock">Out of stock</option><option value="coming_soon">Coming soon</option></select>
                <textarea name="description" defaultValue={p?.description ?? ""} placeholder="Description" className={`${sel} md:col-span-2`} rows={3} aria-label="Description" />
                <Input name="image_url" defaultValue={p?.image_url ?? ""} placeholder="Image address (or upload below)" aria-label="Image address" />
                <Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload photo" />
                <div className="flex flex-wrap gap-4 text-sm md:col-span-2">
                  <label><input type="checkbox" name="active" defaultChecked={p?.is_active ?? true} /> Active</label>
                  <label><input type="checkbox" name="featured" defaultChecked={p?.is_featured} /> Featured</label>
                  <label><input type="checkbox" name="original" defaultChecked={p?.is_original} /> Original ChoraNami product</label>
                </div>
                <div className="flex gap-2 md:col-span-2"><Button disabled={busy}>Save product</Button><Button type="button" variant="outline" onClick={() => setEditP(null)}>Cancel</Button></div>
              </>; })()}
            </form>
          )}
          {data.products.map((p) => (
            <article key={p.id} className="space-y-2 border-b border-border py-3">
              <div className="flex flex-wrap items-center gap-3">
                {p.image_url ? <img src={p.image_url} alt={p.name} className="h-14 w-14 rounded-md object-cover" /> : <div className="h-14 w-14 rounded-md bg-muted" />}
                <div className="flex-1"><p className="font-semibold">{p.name} {!p.is_active && <span className="text-xs text-muted-foreground">(inactive)</span>} {p.is_featured && <span className="text-xs text-brand-gold">★ featured</span>}</p><p className="text-sm text-muted-foreground">{catName(p.category_id)} · {p.price != null ? kes(p.price) : "no price"} · stock {p.stock_quantity} · {shopLabel(p.availability_status)}</p></div>
                <Button size="sm" variant="outline" onClick={() => setEditP(p)}>Edit</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => { if (window.confirm(`Delete ${p.name}? Past orders keep their record.`)) void act(() => delP({ data: { id: p.id } })); }}>Delete</Button>
              </div>
              <div className="ml-16 space-y-1 text-sm">
                {data.variants.filter((v) => v.product_id === p.id).map((v) => (
                  <div key={v.id} className="flex flex-wrap items-center gap-2">{v.variant_name}: {v.variant_value} · {Number(v.price_adjustment) ? `${kes(v.price_adjustment)} extra · ` : ""}stock {v.stock_quantity}
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => { const st = window.prompt("New stock quantity", String(v.stock_quantity)); if (st !== null) void act(() => saveV({ data: { id: v.id, product_id: p.id, variant_name: v.variant_name, variant_value: v.variant_value, price_adjustment: Number(v.price_adjustment), stock_quantity: Number(st) } })); }}>Stock</Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => void act(() => saveV({ data: { id: v.id, product_id: p.id, variant_name: v.variant_name, variant_value: v.variant_value, price_adjustment: 0, stock_quantity: 0, remove: true } }))}>Remove</Button>
                  </div>
                ))}
                <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const el = e.currentTarget; void act(async () => { await saveV({ data: { product_id: p.id, variant_name: String(f.get("vn")), variant_value: String(f.get("vv")), price_adjustment: Number(f.get("pa") || 0), stock_quantity: Number(f.get("vs") || 0) } }); el.reset(); }); }}>
                  <Input name="vn" required placeholder="Option (e.g. Colour)" className="h-8 w-36" aria-label="Option name" />
                  <Input name="vv" required placeholder="Value (e.g. Red)" className="h-8 w-32" aria-label="Option value" />
                  <Input name="pa" type="number" step="0.01" placeholder="Extra KES" className="h-8 w-24" aria-label="Price difference" />
                  <Input name="vs" type="number" min={0} placeholder="Stock" className="h-8 w-20" aria-label="Option stock" />
                  <Button size="sm" variant="outline" disabled={busy}>Add option</Button>
                </form>
              </div>
            </article>
          ))}
        </section>
      )}

      {tab === "categories" && (
        <section className="space-y-4">
          <Button onClick={() => setEditC("new")}>Add category</Button>
          {editC && (
            <form className="grid gap-3 rounded-lg border border-border bg-card p-4 md:grid-cols-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const cur = editC === "new" ? null : editC; void act(async () => {
              const img = (await uploadImage(f.get("photo") as File)) ?? (String(f.get("image_url") || "") || null);
              const name = String(f.get("name"));
              await saveC({ data: { id: cur?.id, name, slug: slugify(String(f.get("slug") || name)), description: String(f.get("description") || "") || null, image_url: img, status: f.get("status") as "available", is_active: f.get("active") === "on", display_order: Number(f.get("order") || 0), coming_soon_message: String(f.get("message") || "") || null } });
              setEditC(null);
            }); }}>
              {(() => { const c = editC === "new" ? null : editC; return <>
                <Input name="name" required defaultValue={c?.name} placeholder="Category name" aria-label="Category name" />
                <Input name="slug" defaultValue={c?.slug} placeholder="Web address name (auto)" aria-label="Slug" />
                <select name="status" defaultValue={c?.status ?? "available"} className={sel} aria-label="Status"><option value="available">Available Now</option><option value="coming_soon">Coming Soon</option></select>
                <Input name="order" type="number" min={0} defaultValue={c?.display_order ?? data.categories.length + 1} aria-label="Display order" />
                <textarea name="description" defaultValue={c?.description ?? ""} placeholder="Description" className={sel} rows={2} aria-label="Description" />
                <textarea name="message" defaultValue={c?.coming_soon_message ?? ""} placeholder="Coming soon message" className={sel} rows={2} aria-label="Coming soon message" />
                <Input name="image_url" defaultValue={c?.image_url ?? ""} placeholder="Image address (or upload)" aria-label="Image address" />
                <Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Upload image" />
                <label className="text-sm"><input type="checkbox" name="active" defaultChecked={c?.is_active ?? true} /> Active</label>
                <div className="flex gap-2 md:col-span-2"><Button disabled={busy}>Save category</Button><Button type="button" variant="outline" onClick={() => setEditC(null)}>Cancel</Button></div>
              </>; })()}
            </form>
          )}
          {data.categories.map((c) => (
            <article key={c.id} className="flex flex-wrap items-center gap-3 border-b border-border py-3">
              <div className="flex-1"><p className="font-semibold">{c.display_order}. {c.name} {!c.is_active && <span className="text-xs text-muted-foreground">(inactive)</span>}</p><p className="text-sm text-muted-foreground">{c.status === "available" ? "Available Now" : "Coming Soon"}</p></div>
              <Button size="sm" variant="outline" onClick={() => setEditC(c)}>Edit</Button>
            </article>
          ))}
        </section>
      )}

      {tab === "orders" && (
        <section className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{["Order", "Customer", "Total", "Date", "Order status", "Payment"].map((h) => <th key={h} className="p-2">{h}</th>)}</tr></thead>
            <tbody>
              {data.orders.map((o) => (
                <Fragment key={o.id}>
                  <tr key={o.id} className={`cursor-pointer border-t border-border ${o.order_status === "new" ? "font-semibold" : ""}`} onClick={() => setOpenOrder(openOrder === o.id ? null : o.id)}>
                    <td className="p-2 text-brand-blue">{o.order_number}</td>
                    <td className="p-2">{o.customer_name}<br />{o.customer_phone}{o.customer_email && <><br />{o.customer_email}</>}</td>
                    <td className="p-2">{kes(o.total_amount)}</td>
                    <td className="p-2">{new Date(o.created_at).toLocaleString("en-KE")}</td>
                    <td className="p-2" onClick={(e) => e.stopPropagation()}><select aria-label={`Status for ${o.order_number}`} className={sel} disabled={busy} value={o.order_status} onChange={(e) => void act(() => upd({ data: { id: o.id, order_status: e.target.value as any, payment_status: o.payment_status } }))}>{SHOP_ORDER_STATUSES.map((x) => <option key={x} value={x}>{shopLabel(x)}</option>)}</select></td>
                    <td className="p-2" onClick={(e) => e.stopPropagation()}><select aria-label={`Payment for ${o.order_number}`} className={sel} disabled={busy} value={o.payment_status} onChange={(e) => void act(() => upd({ data: { id: o.id, order_status: o.order_status, payment_status: e.target.value as any } }))}>{SHOP_PAYMENT_STATUSES.map((x) => <option key={x} value={x}>{shopLabel(x)}</option>)}</select></td>
                  </tr>
                  {openOrder === o.id && (
                    <tr key={`${o.id}-d`}><td colSpan={6} className="bg-muted/40 p-3">
                      {o.notes && <p className="mb-2">Notes: {o.notes}</p>}
                      <ul>{o.items.map((i: any) => <li key={i.id}>{i.product_name}{i.variant_label ? ` (${i.variant_label})` : ""} × {i.quantity} @ {kes(i.unit_price)} = {kes(i.subtotal)}</li>)}</ul>
                    </td></tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
          {!data.orders.length && <p className="py-6 text-muted-foreground">No orders yet.</p>}
        </section>
      )}
    </main>
  );
}
