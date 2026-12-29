import { createContext, useContext } from "react";

export type Layout = "classic" | "web";
export const LayoutContext = createContext<Layout>("classic");
export const useWebLayout = () => useContext(LayoutContext) === "web";
