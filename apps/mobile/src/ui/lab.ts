import type { AppColors, Scheme } from "./palette";

export const LAB_MARK = require("../../assets/images/lab.png");
export const LAB_ACCENT = "#ff8756";
export const LAB_INK = "#28160e";

export function labColors(colors: AppColors, scheme: Scheme): AppColors {
  if (scheme === "light") return { ...colors, agent: "#a63d12" };
  return {
    ...colors,
    bg: "#191a1d",
    grouped: "#191a1d",
    surface: "#191a1d",
    pane: "#131416",
    sunken: "#131416",
    raised: "#222327",
    raised2: "#292a2e",
    surfaceRaised: "#222327",
    surfaceSunken: "#131416",
    line: "#303135",
    line2: "#414246",
    separator: "#303135",
    ink: "#f0f0f1",
    ink2: "#d4d4d8",
    muted: "#a0a1ab",
    faint: "#9b9ca5",
    ok: "#64d6a5",
    warn: "#efbd58",
    agent: LAB_ACCENT,
    bubble: "#372723",
    msgBubble: "#222327",
    rowLit: "#372723",
  };
}
