import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input type={type} className={cn("flex h-10 w-full rounded-lg border border-[#d5dae0] bg-white px-3 py-2 text-[13px] text-ink shadow-[0_1px_2px_rgba(16,24,40,.04)] outline-none transition placeholder:text-[#8b9298] hover:border-[#bfc6ce] focus-visible:border-sage focus-visible:ring-2 focus-visible:ring-sage/20 data-[valid=true]:border-olive data-[valid=true]:focus-visible:ring-olive/20 disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}