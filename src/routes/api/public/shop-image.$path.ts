import { createFileRoute } from "@tanstack/react-router";

// Public read proxy for shop photos uploaded by admins (bucket "marketplace", folder "shop/").
export const Route = createFileRoute("/api/public/shop-image/$path")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = decodeURIComponent(params.path ?? "");
        if (!/^shop\/[a-zA-Z0-9-]+\.(jpeg|jpg|png|webp)$/.test(path)) return new Response("Not found", { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.storage.from("marketplace").download(path);
        if (error || !data) return new Response("Not found", { status: 404 });
        return new Response(await data.arrayBuffer(), { headers: { "content-type": data.type || "image/jpeg", "cache-control": "public, max-age=3600" } });
      },
    },
  },
});
