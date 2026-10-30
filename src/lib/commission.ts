// Commission on the full gross sale amount (before expenses). Whole KES.
export const COMMISSION_RATE = 5;
export function calcCommission(grossKes: number, ratePercent: number) {
  const commission = Math.round((grossKes * ratePercent) / 100);
  return { gross: grossKes, commission, creatorShare: grossKes - commission };
}

export function makeOrderRef() {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `CN-${ymd}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || "item";
}

export const ORDER_STATUSES = [
  "new_request", "awaiting_confirmation", "confirmed", "payment_pending", "paid",
  "preparing", "dispatched", "completed", "cancelled", "refunded",
] as const;
export const PRODUCT_STATUSES = ["draft", "pending", "approved", "rejected", "sold_out", "suspended", "archived"] as const;
export const CREATOR_STATUSES = ["pending", "approved", "rejected", "suspended", "closed"] as const;
export const CONSENT_PURPOSES = [
  { key: "display", label: "Show my child's profile and creative work publicly", required: true },
  { key: "sale", label: "Offer my child's work for sale", required: true },
  { key: "promotion", label: "Use approved images in ChoraNami website and social media promotion (optional)", required: false },
] as const;
export const statusLabel = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
