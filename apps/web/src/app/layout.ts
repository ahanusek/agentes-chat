import { createContext, useContext } from "react";
import type { DesktopPlatform } from "@/lib/desktop";

export type Layout = "classic" | "web";

export function layoutFor(platform: DesktopPlatform | null): Layout {
  return platform === "windows" || platform === "linux" ? "classic" : "web";
}

export const LayoutContext = createContext<Layout>("classic");
export const useWebLayout = () => useContext(LayoutContext) === "web";
