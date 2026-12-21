import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("flex h-10 w-full rounded-[9px] border border-[#d9d0bd] bg-transparent px-3 text-[13px] text-ink outline-none transition focus-visible:border-sage focus-visible:ring-2 focus-visible:ring-sage/20 data-[valid=true]:border-olive data-[valid=true]:focus-visible:ring-olive/20 disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}