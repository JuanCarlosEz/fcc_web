import { ChevronLeft, ChevronRight } from "lucide-react";

export function TablePagination({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const button = "grid size-8 place-items-center rounded-lg border border-[#d5dae0] bg-white text-ink hover:bg-[#f3f4f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage disabled:opacity-40";
  if (!total) return null;
  return (
    <nav className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-xs tabular-nums text-muted" aria-label="Paginación">
      <span>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}</span>
      <div className="flex items-center gap-2">
        <button className={button} type="button" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Página anterior"><ChevronLeft className="size-4" aria-hidden="true" /></button>
        <span>{page} / {pages}</span>
        <button className={button} type="button" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Página siguiente"><ChevronRight className="size-4" aria-hidden="true" /></button>
      </div>
    </nav>
  );
}