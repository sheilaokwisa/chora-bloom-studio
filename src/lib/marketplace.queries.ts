import { queryOptions } from '@tanstack/react-query';
import { listCategories,listPublicProducts,getPublicProduct,getPublicCreator,myCreators,myProducts,myOrders,adminMarketplace } from './marketplace.functions';
export const categoriesQuery=queryOptions({queryKey:['market-categories'],queryFn:()=>listCategories()});
export const productsQuery=(category?:string,creator?:string)=>queryOptions({queryKey:['market-products',category,creator],queryFn:()=>listPublicProducts({data:{category,creator}})});
export const productQuery=(slug:string)=>queryOptions({queryKey:['market-product',slug],queryFn:()=>getPublicProduct({data:{slug}})});
export const creatorQuery=(slug:string)=>queryOptions({queryKey:['market-creator',slug],queryFn:()=>getPublicCreator({data:{slug}})});
export const guardianQuery=queryOptions({queryKey:['market-guardian'],queryFn:async()=>{const [profiles,products,orders]=await Promise.all([myCreators(),myProducts(),myOrders()]);return {...profiles,products,orders};}});
export const adminMarketQuery=queryOptions({queryKey:['market-admin'],queryFn:()=>adminMarketplace()});
