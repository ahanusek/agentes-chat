import type { Issue } from "@agenteschat/client";
import { taskRows } from "@agenteschat/client/lib/task-tree";

/** The detail API supplies subIssues. The workspace list returns separate rows instead. */
export function taskFamilies(issues: Issue[], person: string | null = null) {
  return taskRows(issues, { mine: !!person, userId: person ?? "", label: "" }).map(({ task, children }) =>
    children.length ? { ...task, subIssues: children } : task,
  );
}
