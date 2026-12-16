"use client";

import { useIsAdmin } from "@/components/layout/access";

import { useId, useRef, useState, type ReactNode } from "react";
import { GodzillaMark } from "@/components/brand/minduck-brand";
import { RecordActions } from "@/components/shared/record-card";

export function ShowcaseCard({ title, category, number, tabs, onEdit, onDelete }: {
  title: string;
  category: string;
  number: number;
  tabs: { label: string; content: ReactNode }[];
  onEdit: () => void;
  onDelete: () => void;
}) {
  const isAdmin = useIsAdmin();
  const id = useId();
  const [selected, setSelected] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return (
    <article className="showcase-card" data-tone={number % 2 ? "coral" : "amber"}>
      <header className="showcase-header">
        <div className="min-w-0"><p>{category}</p><h3 title={title}>{title}</h3></div>
        <GodzillaMark className="size-14" />
      </header>
      <div className="showcase-tabs" role="tablist" aria-label={`Detail ${title}`}>
        {tabs.map((tab, index) => <button
          key={tab.label} ref={(element) => { buttons.current[index] = element; }} type="button"
          role="tab" id={`${id}-tab-${index}`} aria-controls={`${id}-panel-${index}`}
          aria-selected={selected === index} tabIndex={selected === index ? 0 : -1}
          onClick={() => setSelected(index)}
          onKeyDown={(event) => {
            let next = selected;
            if (event.key === "ArrowRight") next = (selected + 1) % tabs.length;
            else if (event.key === "ArrowLeft") next = (selected - 1 + tabs.length) % tabs.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = tabs.length - 1;
            else return;
            event.preventDefault(); setSelected(next); buttons.current[next]?.focus();
          }}
        >{tab.label}</button>)}
      </div>
      <div className="showcase-body">
        {tabs.map((tab, index) => <div key={tab.label} role="tabpanel" id={`${id}-panel-${index}`} aria-labelledby={`${id}-tab-${index}`} tabIndex={0} hidden={selected !== index} className="showcase-panel">{tab.content}</div>)}
        <span className="showcase-number" aria-label={`Nomor ${number}`}>{String(number).padStart(2, "0")}</span>
      </div>
      {isAdmin && <footer className="showcase-actions"><RecordActions name={title} onEdit={onEdit} onDelete={onDelete} /></footer>}
    </article>
  );
}
