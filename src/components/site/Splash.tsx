/** Decorative splashes were removed in the redesign. Kept as no-ops so older pages still render. */
export function SplashBlob(_props: { className?: string; color?: string; delay?: number }) {
  return null;
}

export function SplashDivider() {
  return <div aria-hidden="true" className="mx-auto h-px w-16 bg-brand-gold" />;
}
