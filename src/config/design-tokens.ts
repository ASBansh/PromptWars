export const designTokens = {
  colors: {
    background: {
      ivory: "#FAF8F5",
      stone: "#F3EFE9",
      elevated: "#FFFFFF",
      tint: "#EAF3EE",
    },
    ink: {
      primary: "#141C24",
      secondary: "#4A5562",
      muted: "#6E7885",
      inverse: "#FFFFFF",
    },
    accent: {
      forest: "#1B5E42",
      forestHover: "#154A34",
      emeraldSoft: "#257A56",
      tint: "#EAF3EE",
      border: "#C4DFD1",
    },
    semantic: {
      success: "#1B5E42",
      successBg: "#EAF3EE",
      warning: "#9A5B13",
      warningBg: "#FEF6EB",
      danger: "#B42318",
      dangerBg: "#FEF3F2",
    },
    border: {
      subtle: "#E6E1D8",
      strong: "#D2CBC0",
    },
  },
  typography: {
    fontSans: '"Inter", "Segoe UI", system-ui, -apple-system, sans-serif',
    fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
    scale: {
      hero: "clamp(2.25rem, 4vw, 3.25rem)",
      h1: "clamp(1.75rem, 2.5vw, 2.25rem)",
      h2: "1.5rem",
      h3: "1.125rem",
      body: "0.9375rem",
      caption: "0.8125rem",
    },
  },
  spacing: {
    sectionY: "py-16 md:py-24",
    container: "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8",
    cardPadding: "p-5 sm:p-6",
  },
  borders: {
    default: "1px solid #E6E1D8",
    strong: "1px solid #D2CBC0",
    accent: "1px solid #C4DFD1",
  },
  radius: {
    sm: "0.5rem",
    md: "0.75rem",
    lg: "1rem",
    xl: "1.25rem",
  },
  shadows: {
    subtle: "0 1px 2px rgba(20, 28, 36, 0.04)",
    card: "0 4px 16px rgba(20, 28, 36, 0.05), 0 1px 3px rgba(20, 28, 36, 0.03)",
    elevated: "0 12px 32px rgba(20, 28, 36, 0.08), 0 2px 6px rgba(20, 28, 36, 0.04)",
  },
  components: {
    button: {
      primary:
        "bg-[#1B5E42] text-white hover:bg-[#154A34] focus-visible:ring-2 focus-visible:ring-[#1B5E42]/40",
      secondary:
        "bg-white text-[#141C24] border border-[#D2CBC0] hover:bg-[#F3EFE9]",
      ghost: "text-[#4A5562] hover:bg-[#F3EFE9] hover:text-[#141C24]",
    },
    input:
      "w-full rounded-lg border border-[#D2CBC0] bg-white px-3.5 py-2.5 text-sm text-[#141C24] placeholder:text-[#6E7885] focus:border-[#1B5E42] focus:outline-none focus:ring-2 focus:ring-[#1B5E42]/15",
    card: "rounded-xl border border-[#E6E1D8] bg-white shadow-[0_4px_16px_rgba(20,28,36,0.04)]",
  },
} as const;
