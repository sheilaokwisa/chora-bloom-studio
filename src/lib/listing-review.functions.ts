// AI-assisted listing check. Flags only; a human admin always decides.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ListingReview = {
  verdict: "ok" | "needs_review";
  flags: { category: string; reason: string }[];
  summary: string;
};

const POLICY = `You screen listings for ChoraNami, a children's (young creators) art marketplace in Kenya, run by guardians.
Flag anything a human should check: personal info about the child (full name with school, address, phone, photos of faces described), contact details or off-platform payment requests, violent/sexual/hateful/drug content, weapons, unsafe items for children (small parts, sharp, toxic materials), counterfeit/branded copies, adult-made or resold goods presented as child-made, misleading claims, price or description inconsistencies, or anything off-topic for handmade children's art.
Be conservative: if unsure, flag. Respond only with the JSON schema.`;

export const reviewListing = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ description: z.string().trim().min(10).max(4000) }).parse(d),
  )
  .handler(async ({ context, data }): Promise<ListingReview | { error: string }> => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden: admin role required");
    const { generateResponse, GatewayError } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateResponse({
        model: "openai/gpt-6-astra",
        instructions: POLICY,
        input: `Listing description:\n"""${data.description}"""`,
        text: {
          format: {
            type: "json_schema",
            name: "listing_review",
            strict: true,
            schema: {
              type: "object",
              additionalProperties: false,
              required: ["verdict", "flags", "summary"],
              properties: {
                verdict: { type: "string", enum: ["ok", "needs_review"] },
                summary: { type: "string" },
                flags: {
                  type: "array",
                  items: {
                    type: "object",
                    additionalProperties: false,
                    required: ["category", "reason"],
                    properties: { category: { type: "string" }, reason: { type: "string" } },
                  },
                },
              },
            },
          },
        },
      });
      let text = "";
      for (const item of res.output ?? []) {
        if (item.type === "message")
          for (const c of item.content) if (c.type === "output_text") text += c.text;
          else if (c.type === "refusal") return { error: "The model declined to review this text. Please review it manually." };
      }
      const parsed = JSON.parse(text) as ListingReview;
      if (parsed.flags.length && parsed.verdict === "ok") parsed.verdict = "needs_review";
      return parsed;
    } catch (e) {
      console.error("reviewListing failed", e);
      if (e instanceof GatewayError) {
        if (e.code === "payment_required" || e.httpStatus === 402) return { error: "AI credits have run out. Please top up and try again." };
        if (e.httpStatus === 429) return { error: "Too many checks right now. Please wait a minute and try again." };
      }
      return { error: "The check could not be completed. Please review this listing manually." };
    }
  });
