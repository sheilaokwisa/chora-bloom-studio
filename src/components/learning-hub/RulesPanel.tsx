import { AlertCircle } from "lucide-react";

type RulesPanelProps = {
  rules: string[];
  title?: string;
};

export function RulesPanel({ rules, title = "Approved rules" }: RulesPanelProps) {
  return (
    <section
      aria-labelledby="rules-title"
      className="rounded-lg border border-border bg-card p-6 shadow-card"
    >
      <div className="flex items-center gap-2">
        <AlertCircle className="h-5 w-5 text-brand-warm" aria-hidden="true" />
        <h2 id="rules-title" className="font-display text-lg">
          {title}
        </h2>
      </div>
      <ul className="mt-4 space-y-3 text-sm leading-relaxed">
        {rules.map((rule) => (
          <li key={rule} className="flex gap-3">
            <span
              aria-hidden="true"
              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-warm"
            />
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
