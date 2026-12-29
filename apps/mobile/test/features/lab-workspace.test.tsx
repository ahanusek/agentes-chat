import { expect, mock, test } from "bun:test";
import { controls, phone, press, show, type, words } from "../render";

const defaults = await import("../../src/config");
mock.module("../../src/config", () => ({ ...defaults, LAB: true, APP_NAME: "SylwetkaPro Lab" }));
const { IssuesScreen } = await import("../../src/features/issues/IssuesScreen");
const { WorkspaceLinks, ConversationTabs } = await import("../../src/features/workspace/WorkspaceNavigation");
const { SubTasks } = await import("../../src/features/issues/TaskLinks");
const { ActivityScreen } = await import("../../src/features/activity/ActivityScreen");

async function tasks() {
  await show(<IssuesScreen />, {
    server: (api) => {
      const list = api.issues.list;
      api.issues.list = async (...args) => {
        const [parent, child] = await list(...args);
        if (!parent || !child) throw new Error("Missing test tasks");
        return [
          { ...child, title: "Review charts", parentIssueId: parent.id, status: "done" },
          { ...parent, title: "Training report", parentIssueId: null, status: "todo" },
        ];
      };
    },
  });
}

test("the list nests a child returned first and shows its progress", async () => {
  await tasks();
  expect(words()).toMatch(/Training report.*1\s*\/\s*1.*Review charts/s);
});

test("switching to the board keeps the child under its parent", async () => {
  await tasks();
  await press("Board");
  expect(words()).toMatch(/Training report.*Review charts/s);
});

test("the conversation opens the selected channel's own files", async () => {
  await show(<ConversationTabs top={0} channelId="training" />);
  await press("Files");
  expect(phone.opened).toContain("/conversation-files?channel=training");
});

test("the workspace opens only my tasks", async () => {
  await show(<WorkspaceLinks />);
  await press("My tasks");
  expect(phone.opened).toContain("/issues?scope=mine");
});

test("the inbox opens on top of the current route", async () => {
  await show(<ActivityScreen pushed />);
  expect(words()).toContain("Inbox");
});

test("the first subtask is attached to the parent and project", async () => {
  const { createFakeApi, seedState, ORG_ID } = await import("../../../web/test/fake-api");
  const api = createFakeApi(seedState());
  const task = await api.issues.create(ORG_ID, { title: "Report" });
  await show(
    <SubTasks issue={{ ...task, project: { id: "training", name: "Training", color: "#ff8756", archived: false } }} />,
  );
  await press("Add subtask");
  expect(phone.opened).toContain(`/issues/new?parent=${task.id}&project=training`);
});

test("a child does not offer a third level", async () => {
  const { createFakeApi, seedState, ORG_ID } = await import("../../../web/test/fake-api");
  const api = createFakeApi(seedState());
  const task = await api.issues.create(ORG_ID, { title: "Review charts" });
  await show(<SubTasks issue={{ ...task, parentIssueId: "parent" }} />);
  expect(controls()).not.toContain("Add subtask");
});

test("creating a subtask sends the parent id to the server", async () => {
  const { NewIssueForm } = await import("../../src/features/issues/NewIssueForm");
  const made: unknown[] = [];
  await show(<NewIssueForm />, {
    params: { parent: "parent-id" },
    server: (api) => {
      const { create } = api.issues;
      api.issues.create = async (...args) => {
        made.push(args.at(-1));
        return create(...args);
      };
    },
  });
  await type("Title", "Plot sessions");
  await press("Create");
  expect(made).toMatchObject([{ parentIssueId: "parent-id", title: "Plot sessions" }]);
});
