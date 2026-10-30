import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { reviewListing, type ListingReview } from "@/lib/listing-review.functions";
import { Button } from "@/components/ui/button";

export function ListingCheck() {
  const check = useServerFn(reviewListing);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ListingReview | null>(null);
  const [error, setError] = useState("");
  async function run() {
    setBusy(true); setError(""); setResult(null);
    try {
      const r = await check({ data: { description: text } });
      if ("error" in r) setError(r.error); else setResult(r);
    } catch (e) { setError(e instanceof Error ? e.message : "Check failed."); }
    finally { setBusy(false); }
  }
  return (
    <section>
      <h2 className="font-display text-2xl">Check a listing</h2>
      <p className="text-sm text-muted-foreground">Paste a product description. The assistant only flags concerns; you make the final decision.</p>
      <textarea aria-label="Product description to check" value={text} onChange={e => setText(e.target.value)} rows={5} maxLength={4000}
        className="mt-3 w-full rounded-md border border-input bg-background p-3" />
      <Button className="mt-2" disabled={busy || text.trim().length < 10} onClick={() => void run()}>{busy ? "Checking…" : "Check listing"}</Button>
      {error && <p role="alert" className="mt-3 text-destructive">{error}</p>}
      {result && (
        <div role="status" className="mt-4 rounded-md border border-border p-4">
          <p className="font-semibold">{result.verdict === "ok" ? "No concerns found" : "Needs human review"}</p>
          <p className="mt-1">{result.summary}</p>
          {result.flags.length > 0 && <ul className="mt-2 list-disc pl-5">{result.flags.map((f, i) => <li key={i}><span className="font-semibold">{f.category}:</span> {f.reason}</li>)}</ul>}
        </div>
      )}
    </section>
  );
}
