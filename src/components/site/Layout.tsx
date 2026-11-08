import type { ReactNode } from "react";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { FloatingActions } from "./FloatingActions";

export function SiteLayout({ children, transparentHeader = false }: { children: ReactNode; transparentHeader?: boolean }) {
  return (
    <div className="site-shell flex min-h-screen flex-col overflow-x-clip">
      <Header />
      <main className="flex-1 pt-20">{children}</main>
      <Footer />
      <FloatingActions />
    </div>
  );
}

