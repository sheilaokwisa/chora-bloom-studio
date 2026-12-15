// Marketplace server functions: public, guardian and admin.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getPublicSupabase } from "@/lib/supabase-server";
import { requireCategoryAvailable } from '@/lib/category-availability';
import { calcCommission, makeOrderRef, slugify, ORDER_STATUSES, PRODUCT_STATUSES, CREATOR_STATUSES, CONSENT_PURPOSES, COMMISSION_RATE } from "@/lib/commission";

const PUBLIC_PRODUCT = "id,title,slug,description,story,price_kes,product_type,stock,cover_url,created_at,category:marketplace_categories(slug,name,status,active),creator:creator_profiles!inner(display_name,slug,status)";

async function assertAdmin(sb: any, userId: string) {
  const { data } = await sb.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (!data) throw new Error("Forbidden: admin role required");
}

// ---------- Public ----------
export const listCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { data } = await getPublicSupabase().from("marketplace_categories").select("id,slug,name,description,status,active").eq('active', true).order("sort_order");
  return data ?? [];
});

export const listPublicProducts = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ category: z.string().optional(), creator: z.string().optional() }).parse(d ?? {}))
  .handler(async ({ data }) => {
    let q: any = getPublicSupabase().from("marketplace_products").select(PUBLIC_PRODUCT).eq("status", "approved").eq("creator.status", "approved").order("created_at", { ascending: false }).limit(200);
    if (data.creator) q = q.eq("creator.slug", data.creator);
    const { data: rows } = await q;
    let list = ((rows ?? []) as any[]).filter(r => !r.category || (r.category.active && r.category.status === 'available'));
    if (data.category) list = list.filter((r) => r.category?.slug === data.category);
    return list as Array<{ id: string; title: string; slug: string; description: string | null; story: string | null; price_kes: number; product_type: string; stock: number; cover_url: string | null; created_at: string; category: { slug: string; name: string } | null; creator: { display_name: string; slug: string } }>;
  });

export const getPublicProduct = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(100) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row } = await getPublicSupabase().from("marketplace_products").select(PUBLIC_PRODUCT).eq("slug", data.slug).eq("status", "approved").eq("creator.status", "approved").maybeSingle();
    if (row?.category && !((row.category as any).active && (row.category as any).status === 'available')) return null;
    return (row ?? null) as { id: string; title: string; slug: string; description: string | null; story: string | null; price_kes: number; product_type: string; stock: number; cover_url: string | null; creator: { display_name: string; slug: string } } | null;
  });

export const getPublicCreator = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().max(100) }).parse(d))
  .handler(async ({ data }) => {
    const { data: row } = await getPublicSupabase().from("creator_profiles").select("display_name,slug,bio,interests,avatar_url").eq("slug", data.slug).eq("status", "approved").maybeSingle();
    return row ?? null;
  });

export const createOrderRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      slug: z.string().max(100),
      quantity: z.number().int().min(1).max(20),
      buyer_name: z.string().trim().min(2).max(100),
      buyer_contact: z.string().trim().min(5).max(150),
      delivery_preference: z.enum(["delivery", "collection"]),
      delivery_details: z.string().max(500).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: p } = await supabaseAdmin.from("marketplace_products").select("id,title,price_kes,stock,status,creator_id,category_id,category:marketplace_categories(active,status),creator:creator_profiles(status)").eq("slug", data.slug).maybeSingle();
    if (!p || p.status !== "approved" || (p as any).creator?.status !== "approved") throw new Error("This creation is not available.");
    if (p.category_id) requireCategoryAvailable(p.category);
    if (p.stock < data.quantity) throw new Error(`Only ${p.stock} available.`);
    const rate = COMMISSION_RATE;
    const total = p.price_kes * data.quantity;
    const c = calcCommission(total, rate);
    // Reserve stock (guarded on current value to avoid overselling)
    const newStock = p.stock - data.quantity;
    const { data: upd } = await supabaseAdmin.from("marketplace_products").update({ stock: newStock, status: newStock === 0 ? "sold_out" : "approved" }).eq("id", p.id).eq("stock", p.stock).select("id");
    if (!upd || upd.length === 0) throw new Error("Availability just changed, please try again.");
    const ref = makeOrderRef();
    const { data: order, error } = await supabaseAdmin.from("marketplace_orders").insert({
      order_ref: ref, product_id: p.id, creator_id: p.creator_id, product_title: p.title,
      unit_price_kes: p.price_kes, quantity: data.quantity, total_kes: total, commission_rate: rate,
      commission_kes: c.commission, creator_share_kes: c.creatorShare,
      buyer_name: data.buyer_name, buyer_contact: data.buyer_contact,
      delivery_preference: data.delivery_preference, delivery_details: data.delivery_details ?? null,
    }).select("id").single();
    if (error) throw new Error("Could not save your request.");
    await supabaseAdmin.from("order_status_history").insert({ order_id: order.id, status: "new_request" });
    return { order_ref: ref, total_kes: total };
  });

// ---------- Guardian ----------
export const myCreators = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("creator_profiles").select("id,display_name,slug,bio,interests,status,moderation_note,created_at").eq("guardian_id", context.userId).order("created_at");
    const { data: consents } = await context.supabase.from("consent_records").select("creator_id,purpose,granted,terms_version,decided_at").eq("guardian_id", context.userId).order("decided_at");
    return { creators: data ?? [], consents: consents ?? [] };
  });

export const createCreator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      display_name: z.string().trim().min(2).max(40),
      bio: z.string().max(400).optional(),
      interests: z.string().max(200).optional(),
      consents: z.record(z.string(), z.boolean()),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    for (const p of CONSENT_PURPOSES) if (p.required && !data.consents[p.key]) throw new Error("Required consent missing.");
    const slug = `${slugify(data.display_name)}-${Math.random().toString(36).slice(2, 6)}`;
    const { data: c, error } = await context.supabase.from("creator_profiles").insert({ guardian_id: context.userId, display_name: data.display_name, slug, bio: data.bio ?? null, interests: data.interests ?? null }).select("id").single();
    if (error) throw new Error(error.message);
    await context.supabase.from("consent_records").insert(CONSENT_PURPOSES.map((p) => ({ guardian_id: context.userId, creator_id: c.id, purpose: p.key, granted: Boolean(data.consents[p.key]) })));
    return { ok: true };
  });

export const updateMyCreator = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), display_name: z.string().trim().min(2).max(40), bio: z.string().max(400), interests: z.string().max(200) }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: owner, error: readError } = await context.supabase.from("creator_profiles").select("id,status").eq("id", data.id).eq("guardian_id", context.userId).maybeSingle();
    if (readError || !owner) throw new Error("Not your creator profile.");
    if (["suspended", "closed", "rejected"].includes(owner.status)) throw new Error("Please contact ChoraNami about this profile before editing it.");
    const { data: saved, error } = await context.supabase.from("creator_profiles").update({ display_name: data.display_name, bio: data.bio, interests: data.interests, status: "pending" }).eq("id", data.id).eq("guardian_id", context.userId).select("id").single();
    if (error || !saved) throw new Error("Could not save this profile.");
    return { ok: true };
  });

export const setConsent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ creator_id: z.string().uuid(), purpose: z.enum(["display", "sale", "promotion"]), granted: z.boolean() }).parse(d))
  .handler(async ({ context, data }) => {
    const { data: creator, error: ownerError } = await context.supabase
      .from("creator_profiles")
      .select("id")
      .eq("id", data.creator_id)
      .eq("guardian_id", context.userId)
      .maybeSingle();
    if (ownerError || !creator) throw new Error("Not your creator profile.");
    const { error } = await context.supabase.from("consent_records").insert({ guardian_id: context.userId, ...data });
    if (error) throw new Error(error.message);
    // Withdrawing required consent hides the profile pending review.
    if (!data.granted && data.purpose !== "promotion") {
      await context.supabase.from("creator_profiles").update({ status: "pending" }).eq("id", data.creator_id).eq("guardian_id", context.userId);
    }
    return { ok: true };
  });

export const myProducts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.from("marketplace_products").select("id,title,slug,description,story,price_kes,product_type,stock,cover_url,status,rejection_reason,category_id,creator_id,creator:creator_profiles!inner(display_name,guardian_id)").eq("creator.guardian_id", context.userId).order("created_at", { ascending: false });
    return (data ?? []) as any[];
  });

const productInput = z.object({
  id: z.string().uuid().optional(),
  creator_id: z.string().uuid(),
  category_id: z.string().uuid(),
  title: z.string().trim().min(2).max(100),
  description: z.string().max(2000).optional(),
  story: z.string().max(2000).optional(),
  price_kes: z.number().int().min(1).max(10_000_000),
  product_type: z.enum(["physical", "digital"]),
  stock: z.number().int().min(0).max(1000),
  cover_url: z.string().max(600).optional().nullable(),
  submit: z.boolean(),
});
export const saveProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => productInput.parse(d))
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    const { data: category } = await sb.from('marketplace_categories').select('active,status').eq('id', data.category_id).maybeSingle();
    requireCategoryAvailable(category);
    const { data: owner } = await sb.from("creator_profiles").select("id").eq("id", data.creator_id).eq("guardian_id", context.userId).maybeSingle();
    if (!owner) throw new Error("Not your creator profile.");
    const fields = {
      creator_id: data.creator_id, category_id: data.category_id, title: data.title,
      description: data.description ?? null, story: data.story ?? null, price_kes: data.price_kes,
      product_type: data.product_type, stock: data.stock, cover_url: data.cover_url ?? null,
      // Any edit returns the listing to draft/review; guardians can never self-approve.
      status: data.submit ? "pending" : "draft",
      submitted_at: data.submit ? new Date().toISOString() : null,
      rejection_reason: null,
    };
    if (data.id) {
      const { error } = await sb.from("marketplace_products").update(fields).eq("id", data.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await sb.from("marketplace_products").insert({ ...fields, slug: `${slugify(data.title)}-${Math.random().toString(36).slice(2, 6)}` });
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const archiveMyProduct = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ context, data }) => {
    const { error } = await context.supabase.from("marketplace_products").update({ status: "archived" }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const myOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // Guardians see fulfilment info only, never buyer contact details.
    const { data } = await context.supabase.from("marketplace_orders").select("order_ref,product_title,quantity,total_kes,commission_kes,creator_share_kes,status,payment_status,settlement_status,created_at,creator:creator_profiles!inner(display_name,guardian_id)").eq("creator.guardian_id", context.userId).order("created_at", { ascending: false });
    return (data ?? []) as any[];
  });

// ---------- Admin ----------
async function audit(sb: any, actor: string, action: string, entity: string, id: string, detail?: string) {
  await sb.from("audit_logs").insert({ actor_id: actor, action, entity, entity_id: id, detail: detail ?? null });
}

export const adminMarketplace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = context.supabase;
    await assertAdmin(sb, context.userId);
    const [creators, products, orders, settings, logs, categories] = await Promise.all([
      sb.from("creator_profiles").select("id,guardian_id,display_name,slug,bio,interests,status,moderation_note,created_at").order("created_at", { ascending: false }),
      sb.from("marketplace_products").select("id,title,slug,price_kes,stock,status,rejection_reason,cover_url,description,created_at,creator:creator_profiles(display_name)").order("created_at", { ascending: false }),
      sb.from("marketplace_orders").select("*").order("created_at", { ascending: false }),
      sb.from("marketplace_settings").select("key,value"),
      sb.from("audit_logs").select("action,entity,detail,created_at").order("created_at", { ascending: false }).limit(100),
      sb.from('marketplace_categories').select('id,name,status,active').order('sort_order'),
    ]);
    return { creators: creators.data ?? [], products: (products.data ?? []) as any[], orders: orders.data ?? [], settings: settings.data ?? [], logs: logs.data ?? [], categories: categories.data ?? [] };
  });

export const adminSetCreatorStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), status: z.enum(CREATOR_STATUSES), note: z.string().max(500).optional() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.status === "approved") {
      const { data: creator, error: creatorError } = await context.supabase
        .from("creator_profiles")
        .select("guardian_id")
        .eq("id", data.id)
        .maybeSingle();
      if (creatorError || !creator) throw new Error("Creator profile not found.");
      const { data: cons, error: consentError } = await context.supabase
        .from("consent_records")
        .select("purpose,granted,decided_at")
        .eq("creator_id", data.id)
        .eq("guardian_id", creator.guardian_id)
        .order("decided_at");
      if (consentError) throw new Error("Could not verify guardian consent.");
      const latest: Record<string, boolean> = {};
      for (const c of cons ?? []) latest[c.purpose] = c.granted;
      if (!latest.display || !latest.sale) throw new Error("Guardian consent for display and sale is not recorded.");
    }
    const { error } = await context.supabase.from("creator_profiles").update({ status: data.status, moderation_note: data.note ?? null }).eq("id", data.id);
    if (error) throw new Error(error.message);
    await audit(context.supabase, context.userId, `creator_${data.status}`, "creator_profile", data.id, data.note);
    return { ok: true };
  });

export const adminSetProductStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), status: z.enum(PRODUCT_STATUSES), reason: z.string().max(500).optional() }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const patch: Record<string, unknown> = { status: data.status, rejection_reason: data.status === "rejected" ? data.reason ?? "Please revise and resubmit." : null };
    if (data.status === "approved") patch.approved_at = new Date().toISOString();
    const { error } = await context.supabase.from("marketplace_products").update(patch as any).eq("id", data.id);
    if (error) throw new Error(error.message);
    await audit(context.supabase, context.userId, `product_${data.status}`, "product", data.id, data.reason);
    return { ok: true };
  });

export const adminUpdateOrder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      status: z.enum(ORDER_STATUSES).optional(),
      payment_status: z.enum(["unpaid", "paid", "partially_refunded", "refunded"]).optional(),
      settlement_status: z.enum(["pending", "due", "settled"]).optional(),
      note: z.string().max(500).optional(),
    }).parse(d),
  )
  .handler(async ({ context, data }) => {
    const sb = context.supabase;
    await assertAdmin(sb, context.userId);
    const { data: o } = await sb.from("marketplace_orders").select("status,product_id,quantity").eq("id", data.id).single();
    const patch: Record<string, unknown> = {};
    if (data.status) patch.status = data.status;
    if (data.payment_status) patch.payment_status = data.payment_status;
    if (data.settlement_status) patch.settlement_status = data.settlement_status;
    const { error } = await sb.from("marketplace_orders").update(patch as any).eq("id", data.id);
    if (error) throw new Error(error.message);
    // Restore stock once when an order is cancelled/refunded
    const releasing = (s?: string) => s === "cancelled" || s === "refunded";
    if (data.status && releasing(data.status) && !releasing(o?.status) && o?.product_id) {
      const { data: p } = await sb.from("marketplace_products").select("stock,status").eq("id", o.product_id).single();
      if (p) await sb.from("marketplace_products").update({ stock: p.stock + o.quantity, status: p.status === "sold_out" ? "approved" : p.status }).eq("id", o.product_id);
    }
    await sb.from("order_status_history").insert({ order_id: data.id, status: data.status ?? data.payment_status ?? data.settlement_status ?? "update", note: data.note ?? null, changed_by: context.userId });
    await audit(sb, context.userId, "order_update", "order", data.id, JSON.stringify(patch));
    return { ok: true };
  });

export const adminSetCommission = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ rate: z.literal(COMMISSION_RATE) }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from("marketplace_settings").upsert({ key: "commission_rate", value: String(data.rate) });
    if (error) throw new Error(error.message);
    await audit(context.supabase, context.userId, "commission_rate_changed", "setting", "00000000-0000-0000-0000-000000000000", String(data.rate));
    return { ok: true };
  });

export const adminSetCategoryStatus = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), status: z.enum(['available', 'coming_soon']) }).parse(d))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.supabase, context.userId);
    const { error } = await context.supabase.from('marketplace_categories').update({ status: data.status }).eq('id', data.id);
    if (error) throw new Error(error.message);
    await audit(context.supabase, context.userId, 'category_status_changed', 'category', data.id, data.status);
    return { ok: true };
  });
