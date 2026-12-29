import { expect, test } from "bun:test";
import type { Issue } from "@agenteschat/client";
import { progress, taskRows } from "../src/workspace/tree";

const filters = { mine: false, label: "", userId: "me" };
const task = (id: string, parentIssueId?: string): Issue => ({
  id,
  number: Number(id),
  parentIssueId,
  title: id,
  description: "",
  status: "todo",
  columnId: null,
  boardRank: Number(id),
  priority: "normal",
  assignees: [],
  labels: [],
  dueDate: null,
  criteria: [],
  createdBy: { type: "person", id: "author" },
  source: { type: "manual" },
  channelId: null,
  pullRequests: [],
  githubUrl: null,
  artifacts: [],
  createdAt: "",
  updatedAt: "",
});

test("a step arriving before its parent is shown under it only once", () => {
  const child = task("2", "1");
  const parent = task("1");
  expect(taskRows([child, parent], filters)).toEqual([{ task: parent, children: [child] }]);
});
test("a step is still reachable when the project list excludes its parent", () => {
  const child = task("2", "1");
  expect(taskRows([child], filters).map((r) => r.task)).toEqual([child]);
});
test("my tasks includes work assigned to me inside someone else's task", () => {
  const child = task("2", "1");
  child.assignees = [{ type: "person", id: "me" }];
  expect(taskRows([child, task("1"), task("3")], { ...filters, mine: true }).map((r) => r.task.id)).toEqual(["1"]);
});
test("mine and label must match the same task", () => {
  const child = task("2", "1");
  const parent = task("1");
  child.assignees = [{ type: "person", id: "me" }];
  parent.labels = ["mobile"];
  expect(taskRows([child, parent], { ...filters, mine: true, label: "mobile" })).toEqual([]);
});
test("canceled steps do not prevent full progress", () => {
  expect(progress([{ status: "done" }, { status: "canceled" }])).toEqual({ done: 1, total: 1 });
});
