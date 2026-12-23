import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("flex h-10 w-full rounded-lg border border-[#d5dae0] bg-white px-3 text-[13px] text-[#4b5259] shadow-[0_1px_2px_rgba(16,24,40,.04)] outline-none transition hover:border-[#bfc6ce] focus-visible:border-sage focus-visible:ring-2 focus-visible:ring-sage/20 data-[valid=true]:border-olive data-[valid=true]:focus-visible:ring-olive/20 disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}