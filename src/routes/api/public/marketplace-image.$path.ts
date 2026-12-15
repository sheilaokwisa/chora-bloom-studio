import { createFileRoute } from "@tanstack/react-router";
import { canServeMarketplaceImage } from "@/lib/public-image-access";

// Public read proxy for the private "marketplace" storage bucket.
// Only serves objects from that bucket; nothing else is exposed.
export const Route = createFileRoute("/api/public/marketplace-image/$path")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = decodeURIComponent(params.path ?? "");
        if (!path || path.includes("..") || path.startsWith("/")) {
          return new Response("Bad request", { status: 400 });
        }
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const imageUrl = `/api/public/marketplace-image/${encodeURIComponent(path)}`;
        const { data: references } = await supabaseAdmin.from("marketplace_products")
          .select("cover_url,status,creator:creator_profiles!inner(guardian_id,status)")
          .eq("cover_url", imageUrl).eq("status", "approved")
          .eq("creator.status", "approved").limit(10);
        const authorized = references?.some((reference) =>
          canServeMarketplaceImage(reference, path, imageUrl),
        );
        if (!authorized) return new Response("Not found", { status: 404 });
        const { data, error } = await supabaseAdmin.storage.from("marketplace").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(await data.arrayBuffer(), {
          headers: {
            "content-type": data.type || "image/jpeg",
            "cache-control": "no-store",
          },
        });
      },
    },
  },
});
