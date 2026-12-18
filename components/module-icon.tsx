import type { LucideIcon } from "lucide-react";
import { Armchair, Boxes, ChartColumn, ClipboardList, FileText, LayoutDashboard, PencilRuler, Receipt, Truck, UserCog, Users, Wallet } from "lucide-react";

export type ModuleIconName = "home" | "clients" | "products" | "quotes" | "sales" | "orders" | "inventory" | "suppliers" | "cash" | "reports" | "users";

const icons: Record<ModuleIconName, LucideIcon> = {
  home: LayoutDashboard,
  clients: Users,
  products: Armchair,
  quotes: FileText,
  sales: Receipt,
  orders: PencilRuler,
  inventory: Boxes,
  suppliers: Truck,
  cash: Wallet,
  reports: ChartColumn,
  users: UserCog,
};

export function ModuleIcon({ name, className = "size-[18px]" }: { name: ModuleIconName; className?: string }) {
  const Icon = icons[name];
  return <Icon className={className} strokeWidth={1.75} aria-hidden="true" />;
}