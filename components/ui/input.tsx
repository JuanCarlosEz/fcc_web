import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn("flex h-10 w-full rounded-[9px] border border-[#d9d0bd] bg-transparent px-3 py-2 text-[13px] text-ink outline-none transition placeholder:text-muted/70 focus-visible:border-sage focus-visible:ring-2 focus-visible:ring-sage/20 data-[valid=true]:border-olive data-[valid=true]:focus-visible:ring-olive/20 disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}