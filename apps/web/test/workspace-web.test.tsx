import { afterEach, expect, test } from "bun:test";
import { setupDom } from "@agenteschat/ui/testing/dom";

setupDom();

import { act, cleanup, fireEvent, within } from "@testing-library/react";
import { createFakeApi, ENG_ID, ORG_ID, seedState } from "./fake-api";
import { renderApp, screen, settle } from "./render";

afterEach(() => cleanup());

async function click(el: HTMLElement) {
  await act(async () => fireEvent.click(el));
  await settle(6);
}
async function go() {
  const api = createFakeApi(seedState());
  const parent = await api.issues.create(ORG_ID, { title: "Parent" });
  await api.issues.create(ORG_ID, { title: "Child", parentIssueId: parent.id });
  await renderApp(`/org/${ORG_ID}/c/${ENG_ID}`, { api, layout: "web" });
  await settle(8);
  await click(screen().getByRole("button", { name: "Tarefas do projeto" }));
  return api;
}

test("the web board keeps the task and its progress when switching from list", async () => {
  await go();
  await click(screen().getByRole("button", { name: "Quadro" }));
  expect(screen().getByRole("group", { name: "Parent" }).textContent).toContain("0/1");
});

test("a subtask takes the place of its parent in the drawer and Back restores it", async () => {
  await go();
  await click(screen().getByRole("button", { name: /^Parent/ }));
  const panel = screen().getByRole("complementary", { name: "Detalhes da tarefa" });
  await click(within(panel).getByRole("button", { name: "Child" }));
  await click(
    within(screen().getByRole("complementary", { name: "Subtarefa" })).getByRole("button", { name: "Voltar" }),
  );
  expect(within(panel).getByRole("heading", { name: "Parent" }).textContent).toBe("Parent");
});

test("the inbox opens next to the list and closes with Escape", async () => {
  await go();
  await click(screen().getByRole("button", { name: /^Caixa de entrada/ }));
  const panel = screen().getByRole("complementary", { name: "Caixa de entrada" });
  fireEvent.keyDown(panel, { key: "Escape" });
  await settle(4);
  expect(panel.isConnected).toBe(false);
});

test("creating a subtask updates progress without adding a top-level row", async () => {
  await go();
  await click(screen().getByRole("button", { name: /^Parent/ }));
  const panel = within(screen().getByRole("complementary", { name: "Detalhes da tarefa" }));
  await click(panel.getByRole("button", { name: "Adicionar subtarefa" }));
  fireEvent.change(panel.getByRole("textbox", { name: "Adicionar subtarefa" }), { target: { value: "Second child" } });
  await click(panel.getByRole("button", { name: "Salvar" }));
  expect(screen().getByRole("group", { name: "Parent" }).textContent).toContain("0/2");
});

test("checking off a child updates progress in the drawer and list", async () => {
  await go();
  await click(screen().getByRole("button", { name: /^Parent/ }));
  const panel = within(screen().getByRole("complementary", { name: "Detalhes da tarefa" }));
  await click(panel.getByRole("button", { name: /^#\d+ Child/ }));
  expect(screen().getAllByText("1/1").length).toBe(2);
});
