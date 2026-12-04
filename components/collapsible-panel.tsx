"use client";

import { useId, useState, type ReactNode } from "react";

export function CollapsiblePanel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(true);
  const contentId = useId();
  return <section className="overflow-hidden rounded-xl border border-stone-200 bg-ivory shadow-sm" id="existencias">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 px-5 py-4">
      <div><h2 className="m-0 text-base font-semibold text-ink">{title}</h2>{description && <p className="mb-0 mt-1 text-sm text-muted">{description}</p>}</div>
      <button className="grid size-9 place-items-center rounded-lg border border-stone-200 bg-white text-lg text-sage transition hover:bg-sage/5" type="button" aria-expanded={expanded} aria-controls={contentId} onClick={() => setExpanded((value) => !value)}>
        <span aria-hidden="true">{expanded ? "⌃" : "⌄"}</span>{expanded ? "" : "Mostrar tabla"}
      </button>
    </header>
    {expanded && <div id={contentId}>{children}</div>}
  </section>;
}
