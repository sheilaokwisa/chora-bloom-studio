import { createFileRoute,notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { creatorQuery,productsQuery } from '@/lib/marketplace.queries';
import { MarketShell,ProductGrid,MarketError,Missing,marketHead } from '@/components/marketplace/shared';
export const Route=createFileRoute('/marketplace/creator/$slug')({head:()=>marketHead('Creator profile','Meet a ChoraNami creator and browse their approved creative work.'),loader:async({context,params})=>{if(!await context.queryClient.ensureQueryData(creatorQuery(params.slug)))throw notFound();await context.queryClient.ensureQueryData(productsQuery(undefined,params.slug));},errorComponent:MarketError,notFoundComponent:Missing,component:Page});
function Page(){const {slug}=Route.useParams();const {data:c}=useSuspenseQuery(creatorQuery(slug));const {data:products}=useSuspenseQuery(productsQuery(undefined,slug));return <MarketShell title={c?.display_name??'Creator'}><p className="mb-2 whitespace-pre-wrap">{c?.bio}</p><p className="mb-8 text-muted-foreground">{c?.interests}</p><ProductGrid products={products}/></MarketShell>;}
