"use client";

import { useState } from "react";

interface ExpandableDescriptionProps {
  text?: string | null;
  threshold?: number;
}

export function ExpandableDescription({
  text,
  threshold = 135,
}: ExpandableDescriptionProps) {
  const [expanded, setExpanded] = useState(false);

  const cleanText = (text ?? "").trim();
  if (!cleanText) return null;

  const isLong = cleanText.length > threshold;

  return (
    <div className="mt-2">
      <p
        className={`text-sm leading-relaxed text-slate-600 whitespace-pre-line ${
          expanded ? "" : "line-clamp-3"
        }`}
      >
        {cleanText}
      </p>

      {isLong && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setExpanded((prev) => !prev);
          }}
          aria-expanded={expanded}
          className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#F28C28] hover:text-[#14243A] transition-colors focus:outline-none"
        >
          <span>{expanded ? "Réduire" : "Lire la suite"}</span>
          <span aria-hidden="true" className="text-[11px]">
            {expanded ? "▲" : "▼"}
          </span>
        </button>
      )}
    </div>
  );
}
