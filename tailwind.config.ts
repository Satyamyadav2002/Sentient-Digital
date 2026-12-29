import type { Config } from "tailwindcss";
import { tokens } from "./lib/tokens";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: tokens.colors.canvas,
        surface: tokens.colors.surface,
        "surface-subtle": tokens.colors.surfaceSubtle,
        "surface-hover": tokens.colors.surfaceHover,
        ink: tokens.colors.ink,
        "ink-secondary": tokens.colors.inkSecondary,
        muted: tokens.colors.muted,
        subtle: tokens.colors.subtle,
        hairline: tokens.colors.hairline,
        "hairline-strong": tokens.colors.hairlineStrong,
        accent: {
          DEFAULT: tokens.colors.emerald,
          hover: tokens.colors.emeraldHover,
          soft: tokens.colors.emeraldSoft,
          border: tokens.colors.emeraldBorder,
        },
        forest: {
          DEFAULT: tokens.colors.forest,
          soft: tokens.colors.forestSoft,
          border: tokens.colors.forestBorder,
        },
        amber: {
          DEFAULT: tokens.colors.amber,
          bright: tokens.colors.amberBright,
          soft: tokens.colors.amberSoft,
          border: tokens.colors.amberBorder,
        },
        teal: {
          DEFAULT: tokens.colors.teal,
          soft: tokens.colors.tealSoft,
          border: tokens.colors.tealBorder,
        },
        clay: {
          DEFAULT: tokens.colors.clay,
          soft: tokens.colors.claySoft,
          border: tokens.colors.clayBorder,
        },
        // Keep legacy semantic aliases routed to the emerald/amber palette
        violet: {
          DEFAULT: tokens.colors.forest,
          soft: tokens.colors.forestSoft,
          border: tokens.colors.forestBorder,
        },
        cyan: {
          DEFAULT: tokens.colors.amberBright,
          soft: tokens.colors.amberSoft,
          border: tokens.colors.amberBorder,
        },
        rose: {
          DEFAULT: tokens.colors.clay,
          soft: tokens.colors.claySoft,
          border: tokens.colors.clayBorder,
        },
        success: {
          DEFAULT: tokens.colors.success,
          dark: tokens.colors.successDark,
          soft: tokens.colors.successSoft,
          border: tokens.colors.successBorder,
        },
        warning: {
          DEFAULT: tokens.colors.warning,
          dark: tokens.colors.warningDark,
          soft: tokens.colors.warningSoft,
          border: tokens.colors.warningBorder,
        },
        danger: {
          DEFAULT: tokens.colors.danger,
          dark: tokens.colors.dangerDark,
          soft: tokens.colors.dangerSoft,
          border: tokens.colors.dangerBorder,
        },
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
      },
      borderRadius: {
        card: tokens.radius.card,
        control: tokens.radius.control,
        pill: tokens.radius.pill,
      },
      boxShadow: {
        xs: tokens.shadow.xs,
        sm: tokens.shadow.sm,
        card: tokens.shadow.card,
        lift: tokens.shadow.lift,
        modal: tokens.shadow.modal,
        "accent-glow": tokens.shadow.accentGlow,
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0%)" },
          "100%": { transform: "translateX(-50%)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        floatSlow: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-8px)" },
        },
        pulseSoft: {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        marquee: "marquee 34s linear infinite",
        shimmer: "shimmer 1.8s linear infinite",
        "float-slow": "floatSlow 6s ease-in-out infinite",
        "pulse-soft": "pulseSoft 3s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
