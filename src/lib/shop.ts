// Shared shop constants and pure helpers (safe for browser and server).
export const SHOP_WHATSAPP = "254713268806";
export const SHOP_ORDER_STATUSES = ["new", "awaiting_payment", "paid", "processing", "ready_for_collection", "dispatched", "completed", "cancelled"] as const;
export const SHOP_PAYMENT_STATUSES = ["unpaid", "awaiting_payment", "paid", "refunded"] as const;
export const shopLabel = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
export const kes = (n: number) => `KES ${Number(n).toLocaleString("en-KE")}`;
export const makeShopOrderNumber = () => `CNS-${new Date().toISOString().slice(2, 10).replace(/-/g, "")}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

export type OrderLine = { name: string; variant: string | null; quantity: number; unit: number; subtotal: number };

export function buildWhatsAppMessage(o: { order_number?: string; lines: OrderLine[]; total: number; name?: string; phone?: string; email?: string }) {
  const rows = o.lines.map((l) => `- ${l.name}${l.variant ? ` (${l.variant})` : ""} x${l.quantity} @ ${kes(l.unit)} = ${kes(l.subtotal)}`);
  return [
    "Hello ChoraNami, I would like to order from the Creative Store:",
    o.order_number ? `Order number: ${o.order_number}` : "",
    ...rows,
    `Total: ${kes(o.total)}`,
    o.name ? `Name: ${o.name}` : "",
    o.phone ? `Phone: ${o.phone}` : "",
    o.email ? `Email: ${o.email}` : "",
    "Please confirm availability and how to pay.",
  ].filter(Boolean).join("\n");
}

export const whatsAppUrl = (msg: string) => `https://wa.me/${SHOP_WHATSAPP}?text=${encodeURIComponent(msg)}`;
