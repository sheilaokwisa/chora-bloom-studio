import { StatusBadge } from "./StatusBadge";

export function ModuleCard({
  number,
  title,
  text,
}: {
  number: string;
  title: string;
  text: string;
}) {
  return (
    <li className="flex flex-col rounded-lg border border-border bg-card p-6 shadow-card transition-shadow duration-200 hover:shadow-lg">
      <div className="flex items-start justify-between">
        <span
          aria-label={`Module ${Number(number)}`}
          className="font-display text-4xl leading-none text-brand-gold"
        >
          {number}
        </span>
        <StatusBadge status="pending" label="Setup pending" />
      </div>
      <h3 className="mt-6 font-display text-xl">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
    </li>
  );
}
