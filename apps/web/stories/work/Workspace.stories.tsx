import type { Meta, StoryObj } from "@storybook/react-vite";
import { userEvent, within } from "storybook/test";
import { layoutFor } from "@/app/layout";
import { ENG_ID, ORG_ID, screen } from "../app";

const meta = {
  title: "Web/Work/Workspace",
  parameters: { covers: { files: ["workspace/Tasks.tsx"] } },
} satisfies Meta;
export default meta;

const path = `/org/${ORG_ID}/c/${ENG_ID}`;
const page = () => within(document.body);
async function tasks() {
  await userEvent.click(await page().findByRole("button", { name: "Project tasks" }));
  await page().findByRole("button", { name: "Board" });
}
export const Conversation: StoryObj = screen(path, { layout: "web" });
export const Mac: StoryObj = screen(path, { desktop: { platform: "mac" }, layout: layoutFor("mac"), play: tasks });
export const List: StoryObj = screen(path, { layout: "web", play: tasks });
export const Board: StoryObj = screen(path, {
  layout: "web",
  play: async () => {
    await tasks();
    await userEvent.click(page().getByRole("button", { name: "Board" }));
  },
});
export const Inbox: StoryObj = screen(path, {
  layout: "web",
  play: async () => {
    await userEvent.click(await page().findByRole("button", { name: /^Inbox( \d+)?$/ }));
    await page().findByRole("complementary", { name: "Inbox" });
  },
});
export const TaskDrawer: StoryObj = screen(path, {
  layout: "web",
  play: async () => {
    await tasks();
    await userEvent.click(await page().findByRole("button", { name: "Task details" }));
    await page().findByRole("complementary", { name: "Task details" });
  },
});
