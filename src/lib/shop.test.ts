import { test } from "node:test";
import { strictEqual, ok } from "node:assert";
import { buildWhatsAppMessage, whatsAppUrl } from "./shop";

test("WhatsApp order goes to 0713268806 and lists items and total", () => {
  const msg = buildWhatsAppMessage({ lines: [{ name: "Paintbrushes", variant: null, quantity: 2, unit: 150, subtotal: 300 }], total: 300, name: "Jane", phone: "0700" });
  ok(whatsAppUrl(msg).startsWith("https://wa.me/254713268806?text="));
  ok(msg.includes("Paintbrushes x2"));
  ok(msg.includes("Total: KES 300"));
  ok(msg.includes("Name: Jane"));
});

test("Payment is never claimed in the WhatsApp message", () => {
  const msg = buildWhatsAppMessage({ lines: [], total: 0 });
  strictEqual(/paid/i.test(msg), false);
});
