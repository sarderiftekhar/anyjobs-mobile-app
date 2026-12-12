// Mirror of tailwind.config.js — used in StyleSheet.create and animated values
// where NativeWind class strings can't reach. Keep in sync with the Tailwind config.
export const colors = {
  primary: {
    DEFAULT: "#0064EC",
    dark: "#0052C4",
    light: "#E5F0FE",
  },
  brand: {
    DEFAULT: "#0064EC",
    dark: "#0052C4",
    light: "#E5F0FE",
    navy: "#1E3A8A",
    navyDark: "#163284",
  },
  ink: {
    DEFAULT: "#1A2230",
    soft: "#3A4F64",
    muted: "#6B7F94",
  },
  accent: "#0064EC",
  // Secondary accent (violet) — highlights, gradients, AI features.
  violet: {
    DEFAULT: "#7C3AED",
    soft: "#A78BFA",
    light: "#F3EEFF",
  },
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#0064EC",
  surface: "#FFFFFF",
  background: "#F6F8FB",
  border: "#E5E9F0",
  borderStrong: "#CBD3DD",
  text: {
    primary: "#1A2230",
    secondary: "#3A4F64",
    muted: "#6B7F94",
    inverse: "#FFFFFF",
  },
} as const;

// Fills for expo-linear-gradient. Only the screen heroes are a real gradient
// (deep navy → brand blue → violet). Buttons, icon tiles, bars, chips, logo
// tiles and card frames are solid (owner decision, Dec 2026): their pairs
// repeat one colour so every LinearGradient using them draws a flat fill.
export const gradients = {
  hero: ["#0B1B4D", "#1E3A8A", "#0064EC", "#7C3AED"] as const,
  cta: ["#0064EC", "#0064EC"] as const,
  ctaSoft: ["#E5F0FE", "#E5F0FE"] as const,
  logo: ["#0064EC", "#0064EC"] as const,
  featured: ["#F59E0B", "#F59E0B"] as const,
};
