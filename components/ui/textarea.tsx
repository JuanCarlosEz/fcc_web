import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("flex min-h-[72px] w-full rounded-[9px] border border-[#d9d0bd] bg-transparent px-3 py-2 text-[13px] text-ink outline-none transition placeholder:text-muted/70 focus-visible:border-sage focus-visible:ring-2 focus-visible:ring-sage/20 disabled:cursor-not-allowed disabled:opacity-50", className)} {...props} />;
}