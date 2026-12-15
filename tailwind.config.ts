import typography from "@tailwindcss/typography";
import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";

/**
 * Dark-theme ramps (values live in src/index.css as RGB channels so opacity
 * modifiers like `dark:bg-night-800/40` work). Use these in `dark:` classes
 * instead of Tailwind's zinc/green so dark mode stays on-brand:
 *   night: brand-tinted neutrals (950 page → 900 card → 800 raised → 700 border; 400 secondary text, 100 primary text)
 *   mint:  brand emerald for dark surfaces (400 = brand text/icons, 600 = fill with white text)
 */
const ramp = (name: string, steps: number[]) =>
  Object.fromEntries(steps.map((s) => [s, `rgb(var(--${name}-${s}) / <alpha-value>)`]));
const RAMP_STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 850, 900, 950];

/**
 * Theme tokens are hex values in CSS variables, which Tailwind 3 can't apply an
 * opacity modifier to (`bg-primary/10` used to compile to nothing). Mix with
 * transparent instead, so `bg-primary/10`, `border-outline-variant/20`, etc. work.
 */
type ColorFn = (o: { opacityValue?: string }) => string;
const token =
  (name: string): ColorFn =>
  ({ opacityValue }) => {
    if (opacityValue === undefined || opacityValue === "1" || opacityValue.startsWith("var(")) {
      return `var(--${name})`;
    }
    const n = Number(opacityValue);
    const pct = Number.isFinite(n) ? `${+(n * 100).toFixed(2)}%` : `calc(${opacityValue} * 100%)`;
    return `color-mix(in srgb, var(--${name}) ${pct}, transparent)`;
  };

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      fontFamily: {
        headline: ["Manrope", "system-ui", "sans-serif"],
        display: ["Manrope", "system-ui", "sans-serif"],
        body: ["Inter", "system-ui", "sans-serif"],
        label: ["Inter", "system-ui", "sans-serif"],
      },
      colors: {
        night: ramp("night", RAMP_STEPS),
        mint: ramp("mint", RAMP_STEPS.filter((s) => s !== 850)),
        border: token("border"),
        input: token("input"),
        ring: token("ring"),
        background: token("background"),
        foreground: token("foreground"),
        primary: {
          DEFAULT: token("primary"),
          foreground: token("primary-foreground"),
          container: token("primary-container"),
        },
        secondary: {
          DEFAULT: token("secondary"),
          foreground: token("secondary-foreground"),
          container: token("secondary-container"),
        },
        "on-primary-container": token("on-primary-container"),
        "on-secondary-container": token("on-secondary-container"),
        "tertiary-container": token("tertiary-container"),
        "on-tertiary-container": token("on-tertiary-container"),
        "tertiary-fixed": token("tertiary-fixed"),
        "on-tertiary-fixed": token("on-tertiary-fixed"),
        "surface-container-low": token("surface-container-low"),
        "surface-container": token("surface-container"),
        "surface-container-lowest": token("surface-container-lowest"),
        "on-surface-variant": token("on-surface-variant"),
        "outline-variant": token("outline-variant"),
        destructive: {
          DEFAULT: token("destructive"),
          foreground: token("destructive-foreground"),
        },
        muted: {
          DEFAULT: token("muted"),
          foreground: token("muted-foreground"),
        },
        accent: {
          DEFAULT: token("accent"),
          foreground: token("accent-foreground"),
        },
        popover: {
          DEFAULT: token("popover"),
          foreground: token("popover-foreground"),
        },
        card: {
          DEFAULT: token("card"),
          foreground: token("card-foreground"),
        },
        rating: token("rating"),
        heritage: {
          DEFAULT: token("badge-heritage"),
          foreground: token("badge-heritage-foreground"),
        },
        certified: {
          DEFAULT: token("badge-certified"),
          foreground: token("badge-certified-foreground"),
        },
        sidebar: {
          DEFAULT: token("sidebar-background"),
          foreground: token("sidebar-foreground"),
          primary: token("sidebar-primary"),
          "primary-foreground": token("sidebar-primary-foreground"),
          accent: token("sidebar-accent"),
          "accent-foreground": token("sidebar-accent-foreground"),
          border: token("sidebar-border"),
          ring: token("sidebar-ring"),
        },
      },
      // Text uses of primary/destructive get their own variables: in dark mode the emerald
      // *fill* is too dark to read as text, so text switches to mint (see .dark in index.css).
      textColor: {
        primary: { DEFAULT: token("text-primary"), container: token("text-primary-container") },
        destructive: { DEFAULT: token("text-destructive") },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "fade-in": {
          from: { opacity: "0", transform: "translateY(20px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fade-in 0.6s ease-out forwards",
      },
    },
  },
  plugins: [tailwindcssAnimate, typography],
} satisfies Config;
