import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "default" | "secondary" | "outline" | "ghost" | "destructive";
type ButtonSize = "default" | "sm" | "lg" | "icon";

const variants: Record<ButtonVariant, string> = {
  default: "bg-sage text-white shadow-sm hover:bg-walnut focus-visible:ring-sage",
  secondary: "bg-oak/30 text-ink hover:bg-oak/50 focus-visible:ring-oak",
  outline: "border border-stone-300 bg-white text-ink hover:bg-stone-50 focus-visible:ring-sage",
  ghost: "text-ink hover:bg-stone-100 focus-visible:ring-sage",
  destructive: "bg-red-700 text-white hover:bg-red-800 focus-visible:ring-red-600",
};
const sizes: Record<ButtonSize, string> = {
  default: "h-10 px-4 py-2",
  sm: "h-9 rounded-md px-3",
  lg: "h-11 rounded-lg px-8",
  icon: "size-10",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({ className, variant = "default", size = "default", ...props }: ButtonProps) {
  return <button className={cn("inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50", variants[variant], sizes[size], className)} {...props} />;
}
