import Link from "next/link";
import {
  CalendarDays,
  CalendarRange,
  CloudRain,
  Compass,
  Sparkles,
} from "lucide-react";

export type AgendaRouteKey =
  | "events"
  | "nearby"
  | "weekend"
  | "weather"
  | "surprise";

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const AGENDA_LINKS: Array<{
  key: AgendaRouteKey;
  href: string;
  label: string;
  icon: typeof CalendarDays;
  iconClass: string;
  hoverClass: string;
}> = [
  {
    key: "events",
    href: "/somme/",
    label: "Tous les événements",
    icon: CalendarDays,
    iconClass: "text-amber",
    hoverClass: "hover:border-amber hover:bg-agenda-tint/60",
  },
  {
    key: "nearby",
    href: "/somme/autour-de-moi/",
    label: "Autour de moi",
    icon: Compass,
    iconClass: "text-primary",
    hoverClass: "hover:border-primary hover:bg-primary-tint/50",
  },
  {
    key: "weekend",
    href: "/somme/ce-week-end/",
    label: "Ce week-end",
    icon: CalendarRange,
    iconClass: "text-amber-ink",
    hoverClass: "hover:border-amber hover:bg-amber-tint/60",
  },
  {
    key: "weather",
    href: "/somme/plan-b-meteo/",
    label: "Plan B météo",
    icon: CloudRain,
    iconClass: "text-meteo",
    hoverClass: "hover:border-meteo hover:bg-meteo-tint/60",
  },
  {
    key: "surprise",
    href: "/somme/sortie-surprise/",
    label: "Sortie surprise",
    icon: Sparkles,
    iconClass: "text-amber",
    hoverClass: "hover:border-amber hover:bg-agenda-tint/60",
  },
];

export default function AgendaSubNav({
  current,
  className = "",
}: {
  current: AgendaRouteKey;
  className?: string;
}) {
  const items = AGENDA_LINKS.filter((item) => item.key !== current);

  return (
    <nav
      aria-label="Autres modes de l'agenda"
      className={`flex flex-wrap items-center gap-2 min-w-0 ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`min-h-10 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-surface text-ink border border-line text-small font-display font-bold shadow-xs transition ${item.hoverClass} ${focusClass}`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${item.iconClass}`} aria-hidden />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}