"use client";

import type { ReactNode } from "react";

interface EventDescriptionProps {
  text: string;
}

const HIGHLIGHT_REGEX =
  /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+33\s?|0)[1-9](?:[\s.-]?\d{2}){4}|\b\d+(?:[.,]\d+)?\s?€\b|\bgratuit(?:e|s)?\b|\b(?:sam\.?|dim\.?|lun\.?|mar\.?|mer\.?|jeu\.?|ven\.?)\s+\d{1,2}(?:\/\d{1,2})?(?:\s+(?:et|au|-)\s+(?:sam\.?|dim\.?|lun\.?|mar\.?|mer\.?|jeu\.?|ven\.?)?\s*\d{1,2}(?:\/\d{1,2})?)?\b|\b\d{1,2}\s+et\s+\d{1,2}\s+(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre)\s+\d{4}\b|\b\d{1,2}h(?:\d{2})?(?:\s*(?:à|–|-)\s*\d{1,2}h(?:\d{2})?)?\b)/gi;

function highlightInline(segment: string): ReactNode[] {
  const parts: ReactNode[] = [];
  let lastIndex = 0;
  const regex = new RegExp(HIGHLIGHT_REGEX.source, "gi");

  for (const match of segment.matchAll(regex)) {
    const matchText = match[0];
    const start = match.index ?? 0;

    if (start > lastIndex) {
      parts.push(segment.slice(lastIndex, start));
    }

    parts.push(
      <strong key={`${start}-${matchText}`} className="font-semibold text-ink">
        {matchText}
      </strong>
    );

    lastIndex = start + matchText.length;
  }

  if (lastIndex < segment.length) {
    parts.push(segment.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [segment];
}

function splitEnumerationItems(rawListText: string): string[] {
  // 1) Si des points-virgules séparent nettement des éléments
  if (rawListText.includes(";")) {
    const semiItems = rawListText
      .split(";")
      .map((s) => s.trim().replace(/^[•\-–]\s*/, ""))
      .filter((s) => s.length > 2);
    if (semiItems.length >= 2) return semiItems;
  }

  // 2) Découpe sur ", " lorsque plusieurs segments ressemblent à des animations datées/horodatées
  // ex: "... à 17h (Église Saint-Pierre), Soirée Givrée ... le ven. 18/12 de 19h à 00h, Marché de Noël ..."
  const commaParts = rawListText
    .split(/,\s+(?=(?:[A-ZÀ-ÖÙ-Ü]|\d{1,2}[./]))/)
    .map((s) => s.trim().replace(/^(?:et\s+)/i, "").replace(/\.$/, "").trim())
    .filter(Boolean);

  if (commaParts.length >= 3) {
    return commaParts;
  }

  return [];
}

function parseBlock(block: string): Array<
  | { type: "paragraph"; content: string }
  | { type: "introAndList"; intro: string; items: string[]; outro?: string }
> {
  const cleaned = block.trim().replace(/[ \t]+/g, " ");
  if (!cleaned) return [];

  // Détecte un bloc du type : "Titre / Intro : item1, item2, item3 et item4."
  const colonMatch = cleaned.match(/^([^:]{6,160}?)\s*:\s*(.+)$/);
  if (colonMatch) {
    const intro = colonMatch[1].trim();
    const rest = colonMatch[2].trim();

    // Si une phrase finale suit clairement la dernière énumération (ex: "... et 1 an de la médiathèque avec de nombreuses animations.")
    const listItems = splitEnumerationItems(rest);
    if (listItems.length >= 3) {
      return [
        {
          type: "introAndList",
          intro: `${intro} :`,
          items: listItems,
        },
      ];
    }
  }

  return [{ type: "paragraph", content: cleaned }];
}

export default function EventDescription({ text }: EventDescriptionProps) {
  if (!text || !text.trim()) return null;

  const rawLines = text
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  // Si l'utilisateur a déjà structuré plusieurs lignes (ex: tirets ou puces)
  const bulletLines = rawLines.filter((line) =>
    /^(?:[-*•–]|•|\d+[.)])\s+/.test(line)
  );

  if (bulletLines.length >= 2 && bulletLines.length === rawLines.length) {
    return (
      <div className="mt-6 text-body text-ink-soft leading-relaxed">
        <ul className="space-y-2 list-disc pl-5 marker:text-primary">
          {bulletLines.map((line, idx) => {
            const itemText = line.replace(/^(?:[-*•–]|•|\d+[.)])\s+/, "").trim();
            return (
              <li key={idx} className="pl-1">
                {highlightInline(itemText)}
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  const parsedBlocks = rawLines.flatMap((line) => parseBlock(line));

  return (
    <div className="mt-6 space-y-3.5 text-body text-ink-soft leading-relaxed">
      {parsedBlocks.map((block, idx) => {
        if (block.type === "introAndList") {
          return (
            <div key={idx} className="space-y-2">
              <p className="font-display font-bold text-ink">
                {highlightInline(block.intro)}
              </p>
              <ul className="space-y-1.5 list-disc pl-5 marker:text-primary">
                {block.items.map((item, itemIdx) => (
                  <li key={itemIdx} className="pl-1">
                    {highlightInline(item)}
                  </li>
                ))}
              </ul>
            </div>
          );
        }

        return (
          <p key={idx}>
            {highlightInline(block.content)}
          </p>
        );
      })}
    </div>
  );
}
