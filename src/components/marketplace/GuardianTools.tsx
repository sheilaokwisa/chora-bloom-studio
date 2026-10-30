import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Download } from 'lucide-react';
import { csvFile, downloadFile, portfolioFile } from '@/lib/guardian-downloads';

type Creator = {id:string;display_name:string;bio:string|null;interests:string|null;status:string};
export function GuardianTools({data,busy,save}: {data:{creators:Creator[];products:any[];orders:any[];consents:any[]};busy:boolean;save:(values:{id:string;display_name:string;bio:string;interests:string})=>Promise<void>}) {
  const [editing, setEditing] = useState<Creator | null>(null);
  return <section className="mb-8 space-y-5 border-b border-border pb-6">
    <h2 className="font-display text-2xl">Downloads & creator details</h2>
    <div className="flex flex-wrap gap-3">
      <Button variant="outline" disabled={!data.creators.some(c=>c.status==='approved') || !data.products.some(p=>p.status==='approved')} onClick={()=>downloadFile('choranami-approved-portfolio.html',portfolioFile(data.creators,data.products),'text/html')}><Download/>Approved portfolio</Button>
      <Button variant="outline" disabled={!data.consents.length} onClick={()=>downloadFile('choranami-consent-records.csv',csvFile(data.consents.map(c=>({creator:data.creators.find(p=>p.id===c.creator_id)?.display_name??c.creator_id,purpose:c.purpose,granted:c.granted,terms_version:c.terms_version,decided_at:c.decided_at}))),'text/csv;charset=utf-8')}><Download/>Consent records</Button>
      <Button variant="outline" disabled={!data.orders.length} onClick={()=>downloadFile('choranami-sales-report.csv',csvFile(data.orders.map(o=>({reference:o.order_ref,creation:o.product_title,quantity:o.quantity,gross_kes:o.total_kes,commission_kes:o.commission_kes,creator_share_kes:o.creator_share_kes,status:o.status,payment:o.payment_status,settlement:o.settlement_status,date:o.created_at}))),'text/csv;charset=utf-8')}><Download/>Sales report</Button>
    </div>
    {data.creators.filter(c=>!['suspended','closed','rejected'].includes(c.status)).map(c=><Button key={c.id} variant="ghost" onClick={()=>setEditing(c)}>Edit {c.display_name}</Button>)}
    {editing&&<form className="max-w-xl space-y-3" onSubmit={async e=>{e.preventDefault();const form=new FormData(e.currentTarget);await save({id:editing.id,display_name:String(form.get('display_name')),bio:String(form.get('bio')),interests:String(form.get('interests'))});setEditing(null);}}>
      <label className="block">Display name<Input name="display_name" defaultValue={editing.display_name} minLength={2} maxLength={40} required/></label>
      <label className="block">About their work<Input name="bio" defaultValue={editing.bio??''} maxLength={400}/></label>
      <label className="block">Interests<Input name="interests" defaultValue={editing.interests??''} maxLength={200}/></label>
      <div className="flex gap-3"><Button disabled={busy}>Save for review</Button><Button type="button" variant="ghost" onClick={()=>setEditing(null)}>Cancel</Button></div>
    </form>}
  </section>;
}