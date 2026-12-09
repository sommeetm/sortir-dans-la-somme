import Link from "next/link";
import { CalendarDays, CloudRain, Compass, Sparkles } from "lucide-react";

export type AgendaRouteKey = "events" | "nearby" | "weather" | "surprise";

const focusClass =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const AGENDA_LINKS: Array<{
  key: AgendaRouteKey;
  href: string;
  label: string;
  icon: typeof CalendarDays;
  iconClass: string;
}> = [
  {
    key: "events",
    href: "/",
    label: "Tous les événements",
    icon: CalendarDays,
    iconClass: "text-agenda",
  },
  {
    key: "nearby",
    href: "/autour-de-moi/",
    label: "Autour de moi",
    icon: Compass,
    iconClass: "text-primary",
  },
  {
    key: "weather",
    href: "/plan-b-meteo/",
    label: "Plan B météo",
    icon: CloudRain,
    iconClass: "text-meteo",
  },
  {
    key: "surprise",
    href: "/sortie-surprise/",
    label: "Sortie surprise",
    icon: Sparkles,
    iconClass: "text-amber",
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
      className={`flex items-center gap-2 flex-wrap ${className}`}
    >
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Link
            key={item.key}
            href={item.href}
            className={`min-h-11 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-control bg-surface hover:bg-amber-tint text-ink border border-line text-small font-display font-bold transition shrink-0 ${focusClass}`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${item.iconClass}`} aria-hidden />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
