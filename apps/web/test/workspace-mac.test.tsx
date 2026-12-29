import { afterEach, expect, spyOn, test } from "bun:test";
import { setupDom } from "@agenteschat/ui/testing/dom";

setupDom();

import { act, cleanup, fireEvent } from "@testing-library/react";
import { layoutFor } from "@/app/layout";
import { TABLET_QUERY } from "@/components/sidebar-state";
import { desktopPlatform } from "@/lib/desktop";
import { createFakeApi, ENG_ID, ORG_ID, seedState } from "./fake-api";
import { renderApp, screen, settle } from "./render";

const mac = () =>
  window as {
    __agentesDesktop?: unknown;
    __TAURI_INTERNALS__?: unknown;
    __agentesMenu?: (action: string) => void;
  };
let media: { mockRestore: () => void } | undefined;

async function openMac() {
  mac().__agentesDesktop = { version: "0.9.29", platform: "mac" };
  mac().__TAURI_INTERNALS__ = { invoke: async (cmd: string) => (cmd === "this_mac" ? { orgs: [] } : {}) };
  media = spyOn(window, "matchMedia").mockImplementation(
    (query) =>
      ({
        matches: query === TABLET_QUERY,
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
  await renderApp(`/org/${ORG_ID}/c/${ENG_ID}`, {
    api: createFakeApi(seedState()),
    layout: layoutFor(desktopPlatform()),
  });
  await settle(8);
}

async function menu(action: string) {
  await act(async () => mac().__agentesMenu?.(action));
  await settle(6);
}

afterEach(() => {
  cleanup();
  media?.mockRestore();
  delete mac().__agentesDesktop;
  delete mac().__TAURI_INTERNALS__;
});

test("Mac and browser share the workspace while the other desktop apps keep their layout", () => {
  expect(([null, "mac", "windows", "linux"] as const).map(layoutFor)).toEqual(["web", "web", "classic", "classic"]);
});

test("the Mac app opens with the web workspace's dark theme", async () => {
  await openMac();
  expect(document.documentElement.dataset.theme).toBe("dark");
});

test("the Mac title bar and View menu toggle the same docked sidebar at tablet width", async () => {
  await openMac();
  const nav = screen().getByRole("navigation", { name: "Navegação do workspace" });
  const button = document.querySelector<HTMLElement>("header.titlebar [data-sidebar-toggle]");
  if (!button) throw new Error("Missing title bar toggle");
  const state = () => [nav.dataset.rail, button.getAttribute("aria-expanded")];
  const initial = state();
  await act(async () => fireEvent.click(button));
  const rail = state();
  await menu("toggleSidebar");
  expect([initial, rail, state()]).toEqual([
    ["false", "true"],
    ["true", "false"],
    ["false", "true"],
  ]);
});

test("the Mac Tasks shortcut opens the same board switch as Project tasks", async () => {
  await openMac();
  await menu("goTasks");
  expect(screen().getByRole("button", { name: "Quadro" }).isConnected).toBe(true);
});

test("the Mac Inbox shortcut opens a drawer and keeps it open on repeat", async () => {
  await openMac();
  await menu("goWaiting");
  await menu("goWaiting");
  expect(screen().getByRole("complementary", { name: "Caixa de entrada" }).isConnected).toBe(true);
});
