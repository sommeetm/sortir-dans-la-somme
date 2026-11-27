"use client";

import React from "react";
import { MapPin } from "lucide-react";

export default function MapNavLink() {
  const handleScrollToMap = (e: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("carte");
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }

    const basePath =
      process.env.NODE_ENV === "production" ? "/sortir-dans-la-somme" : "";
    window.location.assign(`${basePath}/#carte`);
  };

  return (
    <a
      href="#carte"
      onClick={handleScrollToMap}
      className="hover:text-sky-200 transition flex items-center gap-1"
    >
      <MapPin className="w-4 h-4" />
      <span>Carte</span>
    </a>
  );
}
