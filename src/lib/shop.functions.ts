// ChoraNami Creative Store ("Shop With Us") server functions.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPublicSupabase } from "@/lib/supabase-server";
import { SHOP_ORDER_STATUSES, SHOP_PAYMENT_STATUSES, makeShopOrderNumber } from "@/lib/shop";

async function assertAdmin(sb: any, userId: string) {
  const { data } = await sb.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Forbidden: admin role required");
}

export type ShopVariant = { id: string; product_id: string; variant_name: string; variant_value: string; price_adjustment: number; stock_quantity: number };
export type ShopProduct = { id: string; category_id: string; name: string; slug: string; description: string | null; price: number | null; image_url: string | null; stock_quantity: number; availability_status: string; is_active: boolean; is_featured: boolean; is_original: boolean };
export type ShopCategory = { id: string; name: string; slug: string; description: string | null; image_url: string | null; status: string; is_active: boolean; display_order: number; coming_soon_message: string | null };

// ---------- Public ----------
export const getShop = createServerFn({ method: "GET" }).handler(async () => {
  const sb = getPublicSupabase();
  const [c, p, v] = await Promise.all([
    sb.from("shop_categories").select("*").eq("is_active", true).order("display_order"),
    sb.from("shop_products").select("*").eq("is_active", true).order("is_featured", { ascending: false }).order("name"),
    sb.from("shop_product_variants").select("*").order("variant_name"),
  ]);
  return { categories: (c.data ?? []) as ShopCategory[], products: (p.data ?? []) as ShopProduct[], variants: (v.data ?? []) as ShopVariant[] };
});

export const placeShopOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({
    customer_name: z.string().trim().min(2).max(100),
    customer_phone: z.string().trim().min(9).max(20).regex(/^[+\d\s-]+$/),
    customer_email: z.string().trim().email().max(150).optional().or(z.literal("")),
    notes: z.string().max(500).optional(),
    items: z.array(z.object({ product_id: z.string().uuid(), variant_id: z.string().uuid().nullable().optional(), quantity: z.number().int().min(1).max(50) })).min(1).max(30),
  }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = [...new Set(data.items.map((i) => i.product_id))];
    const { data: products } = await supabaseAdmin.from("shop_products").select("*, category:shop_categories(status,is_active)").in("id", ids);
    const { data: variants } = await supabaseAdmin.from("shop_product_variants").select("*").in("product_id", ids);
    const lines = data.items.map((i) => {
      const p = (products ?? []).find((x: any) => x.id === i.product_id) as any;
      if (!p || !p.is_active || p.availability_status !== "available" || p.category?.status !== "available" || !p.category?.is_active) throw new Error("One of the items is no longer available.");
      if (p.price == null) throw new Error(`${p.name} does not have a price yet.`);
      const v = i.variant_id ? (variants ?? []).find((x: any) => x.id === i.variant_id && x.product_id === p.id) as any : null;
      if (i.variant_id && !v) throw new Error(`Option for ${p.name} is no longer available.`);
      const stock = v ? v.stock_quantity : p.stock_quantity;
      if (stock < i.quantity) throw new Error(`Only ${stock} of ${p.name}${v ? ` (${v.variant_value})` : ""} left in stock.`);
      const unit = Number(p.price) + Number(v?.price_adjustment ?? 0);
      return { p, v, quantity: i.quantity, unit, subtotal: unit * i.quantity };
    });
    const total = lines.reduce((s, l) => s + l.subtotal, 0);
    const order_number = makeShopOrderNumber();
    const { data: order, error } = await supabaseAdmin.from("shop_orders").insert({
      order_number, customer_name: data.customer_name, customer_phone: data.customer_phone,
      customer_email: data.customer_email || null, notes: data.notes || null, total_amount: total,
    }).select("id").single();
    if (error || !order) throw new Error("Could not save your order. Please try again.");
    await supabaseAdmin.from("shop_order_items").insert(lines.map((l) => ({
      order_id: order.id, product_id: l.p.id, variant_id: l.v?.id ?? null, product_name: l.p.name,
      variant_label: l.v ? `${l.v.variant_name}: ${l.v.variant_value}` : null,
      quantity: l.quantity, unit_price: l.unit, subtotal: l.subtotal,
    })));
    for (const l of lines) {
      if (l.v) await supabaseAdmin.from("shop_product_variants").update({ stock_quantity: l.v.stock_quantity - l.quantity }).eq("id", l.v.id);
      else await supabaseAdmin.from("shop_products").update({ stock_quantity: l.p.stock_quantity - l.quantity, ...(l.p.stock_quantity - l.quantity === 0 ? { availability_status: "out_of_stock" } : {}) }).eq("id", l.p.id);
    }
    return { order_number, total, lines: lines.map((l) => ({ name: l.p.name, variant: l.v ? `${l.v.variant_name}: ${l.v.variant_value}` : null, quantity: l.quantity, unit: l.unit, subtotal: l.subtotal })) };
  });

// ---------- Admin ----------
export const adminShop = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await assertAdmin(context.supabase, context.userId);
  const sb = context.supabase;
  const [c, p, v, o] = await Promise.all([
    sb.from("shop_categories").select("*").order("display_order"),
    sb.from("shop_products").select("*").order("name"),
    sb.from("shop_product_variants").select("*").order("variant_name"),
    sb.from("shop_orders").select("*, items:shop_order_items(*)").order("created_at", { ascending: false }).limit(300),
  ]);
  const products = (p.data ?? []) as ShopProduct[];
  const orders = (o.data ?? []) as any[];
  const stats = {
    totalProducts: products.length,
    activeProducts: products.filter((x) => x.is_active).length,
    outOfStock: products.filter((x) => x.availability_status === "out_of_stock").length,
    totalOrders: orders.length,
    newOrders: orders.filter((x) => x.order_status === "new").length,
    completedOrders: orders.filter((x) => x.order_status === "completed").length,
    paidSales: orders.filter((x) => x.payment_status === "paid").reduce((s, x) => s + Number(x.total_amount), 0),
  };
  return { categories: (c.data ?? []) as ShopCategory[], products, variants: (v.data ?? []) as ShopVariant[], orders, stats };
});

const slug = z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/);

export const saveShopProduct = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid().optional(), category_id: z.string().uuid(), name: z.string().trim().min(2).max(120), slug,
    description: z.string().max(2000).nullable(), price: z.number().min(0).max(10_000_000).nullable(),
    image_url: z.string().max(500).nullable(), stock_quantity: z.number().int().min(0).max(100000),
    availability_status: z.enum(["available", "out_of_stock", "coming_soon"]),
    is_active: z.boolean(), is_featured: z.boolean(), is_original: z.boolean(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { id, ...row } = data;
    const q = id ? context.supabase.from("shop_products").update(row).eq("id", id) : context.supabase.from("shop_products").insert(row);
    const { error } = await q;
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteShopProduct = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("shop_products").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveShopCategory = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid().optional(), name: z.string().trim().min(2).max(80), slug,
    description: z.string().max(1000).nullable(), image_url: z.string().max(500).nullable(),
    status: z.enum(["available", "coming_soon"]), is_active: z.boolean(), display_order: z.number().int().min(0).max(999),
    coming_soon_message: z.string().max(300).nullable(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { id, ...row } = data;
    const { error } = id ? await context.supabase.from("shop_categories").update(row).eq("id", id) : await context.supabase.from("shop_categories").insert(row);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const saveShopVariant = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    id: z.string().uuid().optional(), product_id: z.string().uuid(), variant_name: z.string().trim().min(1).max(60),
    variant_value: z.string().trim().min(1).max(60), price_adjustment: z.number().min(-1_000_000).max(1_000_000),
    stock_quantity: z.number().int().min(0).max(100000), remove: z.boolean().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { id, remove, ...row } = data;
    const sb = context.supabase.from("shop_product_variants");
    const { error } = remove && id ? await sb.delete().eq("id", id) : id ? await sb.update(row).eq("id", id) : await sb.insert(row);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateShopOrder = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), order_status: z.enum(SHOP_ORDER_STATUSES), payment_status: z.enum(SHOP_PAYMENT_STATUSES) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("shop_orders").update({ order_status: data.order_status, payment_status: data.payment_status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });
