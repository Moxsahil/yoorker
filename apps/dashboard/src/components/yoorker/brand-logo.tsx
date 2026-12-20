import { BRAND } from "@/config/brand";
import { cn } from "@/lib/utils";

import { YoorkerWordmark } from "./logo";

export function BrandLogo({
  className,
  markClassName,
  onDark = false,
}: {
  className?: string;
  markClassName?: string;
  onDark?: boolean;
}) {
  const Mark = BRAND.mark;
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Mark className={cn("size-7", markClassName)} />
      <YoorkerWordmark onDark={onDark} className="h-[22px] w-auto" />
      <span className="sr-only">{BRAND.name}</span>
    </span>
  );
}
