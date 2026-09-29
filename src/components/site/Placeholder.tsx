import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Neutral grey slot telling the owner exactly which photo to upload. */
export function PhotoPlaceholder({ label, className }: { label: string; className?: string }) {
  return (
    <div
      role="img"
      aria-label={`Placeholder: ${label}`}
      className={cn("flex h-full w-full flex-col items-center justify-center gap-2 bg-placeholder p-4 text-center", className)}
    >
      <ImageIcon className="h-5 w-5 text-muted-foreground" aria-hidden="true" />
      <span className="max-w-[16rem] text-xs text-muted-foreground">Photo: {label}</span>
    </div>
  );
}
