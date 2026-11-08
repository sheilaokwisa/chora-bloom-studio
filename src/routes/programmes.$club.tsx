import { createFileRoute, redirect } from "@tanstack/react-router";

const MAP: Record<string, string> = { art: "art", "fashion-design": "fashion", crochet: "crochet", "ai-for-teens": "ai-teens", "textile-bead-art": "textile-bead-art" };

// Old URLs now live under /clubs.
export const Route = createFileRoute("/programmes/$club")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/clubs/$club", params: { club: MAP[params.club] ?? "art" }, statusCode: 301 });
  },
});
