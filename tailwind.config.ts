import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        somme: {
          sea: "#1B4965",      // Bleu profond littoral & estuaire
          lagoon: "#3D7A8A",   // Bleu-vert Baie de Somme
          marsh: "#4A7C59",    // Vert prés-salés & nature
          sand: "#F6F3EC",     // Sable doux (fond de page chaleureux)
          pebble: "#E5DFD3",   // Galets picards (bordures)
          amber: "#D97706",    // Touche chaleureuse (incontournables)
        },
      },
    },
  },
  plugins: [],
};
export default config;
