import { createFileRoute,notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { categoriesQuery,productsQuery } from '@/lib/marketplace.queries';
import { MarketShell,ProductGrid,MarketError,Missing,marketHead } from '@/components/marketplace/shared';
export const Route=createFileRoute('/marketplace/category/$slug')({head:({params})=>marketHead(params.slug.replace(/-/g,' '),'Browse guardian-approved creations in the ChoraNami marketplace.'),loader:async({context,params})=>{const cats=await context.queryClient.ensureQueryData(categoriesQuery);if(!cats.some(c=>c.slug===params.slug))throw notFound();await context.queryClient.ensureQueryData(productsQuery(params.slug));},errorComponent:MarketError,notFoundComponent:Missing,component:Page});
function Page(){const {slug}=Route.useParams();const {data:cats}=useSuspenseQuery(categoriesQuery);const {data:products}=useSuspenseQuery(productsQuery(slug));return <MarketShell title={cats.find(c=>c.slug===slug)?.name??'Creations'}><ProductGrid products={products}/></MarketShell>;}
