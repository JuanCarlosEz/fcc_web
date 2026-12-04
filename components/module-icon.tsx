import type { ReactNode } from "react";

export type ModuleIconName = "home" | "clients" | "products" | "quotes" | "sales" | "orders" | "inventory" | "suppliers" | "cash" | "reports" | "users";

const paths: Record<ModuleIconName, ReactNode> = {
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-7h6v7" /></>,
  clients: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 5v1" /></>,
  products: <><path d="m4 7 8-4 8 4v11l-8 3-8-3z" /><path d="m4 7 8 4 8-4M12 11v10M8 5l8 4" /></>,
  quotes: <><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 12h7M9 16h7" /></>,
  sales: <><path d="M5 3h14v18l-3-2-4 2-4-2-3 2z" /><path d="M8 8h8M8 12h8M8 16h4" /></>,
  orders: <><path d="M4 7h16v13H4zM3 4h18M8 11h8M8 15h5" /><path d="M7 7V4m10 3V4" /></>,
  inventory: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5M12 8v5" /></>,
  suppliers: <><path d="M3 7h11v11H3zM14 11h4l3 3v4h-7z" /><circle cx="7" cy="19" r="1.5" /><circle cx="18" cy="19" r="1.5" /><path d="M6 10h5M6 13h4" /></>,
  cash: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M7 5V3h11v2M15 14h3" /><circle cx="12" cy="14" r="1" /></>,
  reports: <><path d="M4 20V11m5 9V5m5 15v-7m5 7V3" /><path d="M2 20h20" /></>,
  users: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 15a5 5 0 0 1 5 5" /></>,
};

export function ModuleIcon({ name, className = "" }: { name: ModuleIconName; className?: string }) {
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

