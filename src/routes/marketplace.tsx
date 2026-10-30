import { createFileRoute,Outlet } from '@tanstack/react-router';
import { marketHead } from '@/components/marketplace/shared';
export const Route=createFileRoute('/marketplace')({head:()=>marketHead('ChoraNami creative marketplace','Browse guardian-approved creative work by ChoraNami children.'),component:()=> <Outlet/>});
