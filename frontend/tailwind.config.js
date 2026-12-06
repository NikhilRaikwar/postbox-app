module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./public/index.html"],
  theme: {
    extend: {
      colors: {
        // Postbox palette
        cream: "#F7F2E8",
        canvas: "#FAF7F2",
        paper: "#FFFDF8",
        side: "#F5F0E8",
        postal: { DEFAULT: "#C84E35", deep: "#B93E30", soft: "#F7DED3" },
        ink: "#29241F",
        ink2: "#716A60",
        mutedtx: "#9A9185",
        line: "#E4DBCE",
        sage: { DEFAULT: "#678253", soft: "#E4EAD9" },
        olive: "#78844A",
        amberp: { DEFAULT: "#B78B41", soft: "#F5EBD5" },
        disabledbg: "#EEE9E0",
        // shadcn compatibility
        background: "hsl(0 0% 100%)",
        foreground: "hsl(24 12% 9%)",
        card: "hsl(0 0% 100%)",
        "card-foreground": "hsl(24 12% 9%)",
        popover: "hsl(0 0% 100%)",
        "popover-foreground": "hsl(24 12% 9%)",
        primary: "hsl(13 57% 50%)",
        "primary-foreground": "hsl(40 45% 97%)",
        secondary: "hsl(39 25% 93%)",
        "secondary-foreground": "hsl(24 12% 9%)",
        muted: "hsl(39 25% 93%)",
        "muted-foreground": "hsl(30 8% 45%)",
        accent: "hsl(39 25% 93%)",
        "accent-foreground": "hsl(24 12% 9%)",
        destructive: "hsl(7 61% 45%)",
        "destructive-foreground": "hsl(40 45% 97%)",
        border: "hsl(34 28% 86%)",
        input: "hsl(34 28% 86%)",
        ring: "hsl(13 57% 50%)",
      },
      fontFamily: {
        display: ["Fraunces", "Georgia", "serif"],
        sans: ["DM Sans", "system-ui", "sans-serif"],
        mono: ["IBM Plex Mono", "Menlo", "monospace"],
      },
      boxShadow: {
        paper: "0 1px 2px rgba(41,36,31,0.04), 0 6px 24px -8px rgba(41,36,31,0.08)",
        lift: "0 2px 4px rgba(41,36,31,0.05), 0 14px 34px -12px rgba(41,36,31,0.16)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(16px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.55s cubic-bezier(0.22, 0.61, 0.36, 1) both",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
