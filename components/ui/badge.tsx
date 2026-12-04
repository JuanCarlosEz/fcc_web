import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Badge({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return <span className={cn("inline-flex items-center rounded-full border border-sage/20 bg-sage/10 px-2.5 py-0.5 text-xs font-semibold text-sage", className)} {...props} />;
}
