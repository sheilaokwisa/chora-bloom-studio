import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Loader2, X } from "lucide-react";
import { listInbox, getInboxItem, setInboxStatus, checkIsAdmin } from "@/lib/admin.functions";
import { InboxNavLink } from "./admin.index";

export const Route = createFileRoute("/_authenticated/admin/inbox")({
  head: () => ({ meta: [
    { title: "Inbox — ChoraNami Admin" },
    { name: "description", content: "Review and respond to ChoraNami form submissions." },
    { property: "og:title", content: "Inbox — ChoraNami Admin" },
    { property: "og:description", content: "ChoraNami team inbox." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex" },
  ] }),
  component: InboxPage,
});

type Item = Awaited<ReturnType<typeof listInbox>>[number];
const TYPE_LABEL: Record<string, string> = { booking: "Booking", contact: "Contact", newsletter: "Newsletter" };

function waNumber(p: string | null) {
  if (!p) return null;
  let d = p.replace(/\D/g, "");
  if (d.startsWith("0")) d = "254" + d.slice(1);
  return d.length >= 9 ? d : null;
}

function InboxPage() {
  const checkAdmin = useServerFn(checkIsAdmin);
  const list = useServerFn(listInbox);
  const roleQ = useQuery({ queryKey: ["is-admin"], queryFn: () => checkAdmin() });
  const q = useQuery({ queryKey: ["admin-inbox"], queryFn: () => list(), enabled: !!roleQ.data?.isAdmin, refetchInterval: 60_000 });
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [open, setOpen] = useState<Item | null>(null);

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).filter((r) =>
      (type === "all" || r.type === type) &&
      (status === "all" || r.status === status) &&
      (!s || [r.sender_name, r.sender_email, r.sender_phone].some((v) => v?.toLowerCase().includes(s))),
    );
  }, [q.data, search, type, status]);

  function exportCsv() {
    const esc = (v: unknown) => { let t = String(v ?? ""); if (/^[=+\-@\t\r]/.test(t)) t = "'" + t; return `"${t.replace(/"/g, '""')}"`; };
    const csv = [
      "type,name,email,phone,summary,date,status",
      ...rows.map((r) => [r.type, r.sender_name, r.sender_email, r.sender_phone, r.summary, r.created_at, r.status].map(esc).join(",")),
    ].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "inbox.csv";
    a.click();
  }

  if (roleQ.isLoading) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-brand-orange" /></div>;
  if (!roleQ.data?.isAdmin) return <div className="p-10 text-center">Admin access required. <Link to="/admin" className="text-brand-orange underline">Go to admin</Link></div>;

  return (
    <div className="min-h-screen bg-hero-wash">
      <header className="border-b border-white/40 glass-card sticky top-0 z-20">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link to="/admin" className="inline-flex items-center gap-2 font-display text-xl font-black text-brand-brown"><ArrowLeft className="h-4 w-4" /> ChoraNami · Admin</Link>
          <div className="ml-auto"><InboxNavLink /></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email or phone" className="min-w-[220px] flex-1 rounded-full border border-input bg-white/70 px-4 py-2 text-sm" />
          <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-full border border-input bg-white/70 px-3 py-2 text-sm">
            <option value="all">All types</option>
            {Object.entries(TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-full border border-input bg-white/70 px-3 py-2 text-sm">
            <option value="all">All statuses</option>
            {["new", "read", "replied", "archived"].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <button type="button" onClick={exportCsv} className="btn-pill bg-gradient-button text-white text-sm">Export CSV</button>
        </div>
        <div className="overflow-x-auto rounded-3xl glass-card shadow-glass">
          <table className="w-full text-sm">
            <thead className="bg-white/50 text-left text-xs uppercase tracking-wider text-brand-brown/70">
              <tr><th className="p-3">Type</th><th className="p-3">Name</th><th className="p-3">Email</th><th className="p-3">Phone</th><th className="p-3">Summary</th><th className="p-3">Date</th><th className="p-3">Status</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.type + r.source_id} onClick={() => setOpen(r)} className={`cursor-pointer border-t border-white/30 hover:bg-white/40 ${r.status === "new" ? "font-bold" : ""}`}>
                  <td className="p-3"><span className="rounded-full bg-secondary px-2 py-0.5 text-xs">{TYPE_LABEL[r.type]}</span></td>
                  <td className="p-3">{r.sender_name ?? "—"}</td>
                  <td className="p-3">{r.sender_email ?? "—"}</td>
                  <td className="p-3">{r.sender_phone ?? "—"}</td>
                  <td className="p-3">{r.summary}</td>
                  <td className="p-3 text-xs">{new Date(r.created_at).toLocaleString()}</td>
                  <td className="p-3 text-xs">{r.status}</td>
                </tr>
              ))}
              {!q.isLoading && rows.length === 0 ? <tr><td colSpan={7} className="p-8 text-center text-brand-brown/60">Nothing here.</td></tr> : null}
              {q.isLoading ? <tr><td colSpan={7} className="p-8 text-center">Loading…</td></tr> : null}
            </tbody>
          </table>
        </div>
      </main>
      {open ? <Detail item={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

function Detail({ item, onClose }: { item: Item; onClose: () => void }) {
  const get = useServerFn(getInboxItem);
  const set = useServerFn(setInboxStatus);
  const qc = useQueryClient();
  const refresh = () => { qc.invalidateQueries({ queryKey: ["admin-inbox"] }); qc.invalidateQueries({ queryKey: ["inbox-new-count"] }); };
  const q = useQuery({
    queryKey: ["inbox-item", item.type, item.source_id],
    queryFn: async () => { const r = await get({ data: { type: item.type, id: item.source_id } }); refresh(); return r; },
  });
  const m = useMutation({
    mutationFn: (s: "replied" | "archived") => set({ data: { type: item.type, id: item.source_id, status: s } }),
    onSuccess: () => { refresh(); toast.success("Updated"); onClose(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed"),
  });
  const wa = waNumber(item.sender_phone);
  const greet = `Hello ${item.sender_name ?? ""}, thank you for contacting ChoraNami.`.replace("  ", " ");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-4" onClick={onClose}>
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-card p-6 shadow-glass" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between">
          <h2 className="font-display text-xl font-black text-brand-brown">{TYPE_LABEL[item.type]} · {item.sender_name ?? item.sender_email}</h2>
          <button type="button" onClick={onClose} aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {q.isLoading ? <p className="mt-4">Loading…</p> : (
          <dl className="mt-4 grid gap-2 text-sm">
            {Object.entries(q.data ?? {}).filter(([k]) => k !== "id").map(([k, v]) => (
              <div key={k} className="grid grid-cols-[140px_1fr] gap-2 border-b border-border pb-1">
                <dt className="text-xs uppercase text-brand-brown/60">{k.replace(/_/g, " ")}</dt>
                <dd className="whitespace-pre-wrap break-words">{v === null || v === "" ? "—" : Array.isArray(v) ? v.join(", ") : String(v)}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="mt-5 flex flex-wrap gap-2">
          {item.sender_email ? <a href={`mailto:${item.sender_email}?subject=${encodeURIComponent("Re: " + (item.summary ?? "ChoraNami"))}`} className="btn-pill bg-gradient-button text-white text-sm">Reply by email</a> : null}
          {wa ? <a href={`https://wa.me/${wa}?text=${encodeURIComponent(greet)}`} target="_blank" rel="noreferrer" className="btn-pill bg-secondary text-sm">Reply on WhatsApp</a> : null}
          <button type="button" onClick={() => m.mutate("replied")} className="btn-pill bg-secondary text-sm">Mark replied</button>
          <button type="button" onClick={() => m.mutate("archived")} className="btn-pill bg-secondary text-sm">Archive</button>
        </div>
      </div>
    </div>
  );
}
