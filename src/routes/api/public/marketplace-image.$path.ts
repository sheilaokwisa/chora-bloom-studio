import { createFileRoute } from "@tanstack/react-router";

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
        const { data: approved } = await supabaseAdmin.from("marketplace_products")
          .select("id,creator:creator_profiles!inner(status)")
          .eq("cover_url", imageUrl).eq("status", "approved")
          .eq("creator.status", "approved").limit(1);
        if (!approved?.length) return new Response("Not found", { status: 404 });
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
