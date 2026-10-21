import { createFileRoute,Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { categoriesQuery,productsQuery } from '@/lib/marketplace.queries';
import { MarketShell,ProductGrid,MarketError,Missing,marketHead } from '@/components/marketplace/shared';
export const Route=createFileRoute('/marketplace/')({head:()=>marketHead('Marketplace',"Paintings, crochet, fashion and digital creations made by ChoraNami children, with guardian consent."),loader:({context})=>Promise.all([context.queryClient.ensureQueryData(categoriesQuery),context.queryClient.ensureQueryData(productsQuery())]),errorComponent:MarketError,notFoundComponent:Missing,component:Page});
function Page(){const {data:categories}=useSuspenseQuery(categoriesQuery);const {data:products}=useSuspenseQuery(productsQuery());return <MarketShell title="ChoraNami Marketplace"><nav className="mb-8 flex flex-wrap gap-5 text-brand-blue">{categories.map(c=><Link key={c.id} to="/marketplace/category/$slug" params={{slug:c.slug}}>{c.name}</Link>)}</nav><ProductGrid products={products}/></MarketShell>;}
