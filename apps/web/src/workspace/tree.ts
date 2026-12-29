import type { Issue } from "@agenteschat/client";
import { isAssignee } from "@agenteschat/client/lib/issues";

type Filters = { mine: boolean; label: string; userId: string };
export type TaskRow = { task: Issue; children: Issue[] };

/** A child can be returned without its parent (visibility, project, or the list limit).
 * Keep it reachable. A filter matching only a child keeps the parent's context. */
export function taskRows(issues: Issue[], filters: Filters): TaskRow[] {
  const byId = new Map(issues.map((i) => [i.id, i]));
  const rows = new Map<string, TaskRow>();
  const matches = (i: Issue) =>
    (!filters.mine || isAssignee(i, "person", filters.userId)) && (!filters.label || i.labels.includes(filters.label));
  for (const i of issues) {
    const parent = i.parentIssueId ? byId.get(i.parentIssueId) : undefined;
    const root = parent ?? i;
    let row = rows.get(root.id);
    if (!row) {
      row = { task: root, children: [] };
      rows.set(root.id, row);
    }
    if (parent) row.children.push(i);
  }
  return [...rows.values()]
    .filter((r) => matches(r.task) || r.children.some(matches))
    .sort((a, b) => a.task.boardRank - b.task.boardRank || b.task.number - a.task.number);
}
export function progress(items: Pick<Issue, "status">[]) {
  const active = items.filter((i) => i.status !== "canceled");
  return { done: active.filter((i) => i.status === "done").length, total: active.length };
}
