import "./tasks.css";
import { type Issue, useIssueAction } from "@agenteschat/client";
import { can } from "@agenteschat/client/lib/permissions";
import { Button, Icon, Input, Locked } from "@agenteschat/ui";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useOrg } from "@/components/org-context";
import { STATUS_ICON } from "@/lib/issues";
import { AssigneeFaces } from "@/pages/IssueAssignees";
import { progress } from "./tree";

type Child = NonNullable<Issue["subIssues"]>[number];

export function Progress({ items }: { items: Child[] }) {
  const { done, total } = progress(items);
  return total > 0 ? (
    <progress className="ws-progress" value={done} max={total} aria-label={`${done}/${total}`} />
  ) : null;
}

export function ChildRows({ items, open }: { items: Child[]; open: (number: number) => void }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  const action = useIssueAction(org.id);
  return (
    <div className="ws-children">
      {items.map((i) => {
        const done = i.status === "done";
        const next = done ? "todo" : "done";
        return (
          <div key={i.id} className="ws-child" data-status={i.status}>
            <Button
              variant="bare"
              className="ws-state"
              aria-pressed={done}
              title={t(`issues.status.${i.status}`)}
              aria-label={`${t("issues.open", { number: i.number, title: i.title })} · ${t(`issues.status.${next}`)}`}
              disabled={!can(org, "post") || action.isPending || i.status === "canceled"}
              onClick={() => action.mutate({ type: "update", id: i.id, patch: { status: next } })}
            >
              <Icon name={STATUS_ICON[i.status]} size={18} />
            </Button>
            <Button variant="bare" className="ws-child-title" onClick={() => open(i.number)}>
              <span>{i.title}</span>
              {i.assignees.length > 0 && <AssigneeFaces all={i.assignees} size="xs" max={2} />}
            </Button>
          </div>
        );
      })}
    </div>
  );
}

export function Subtasks({ issue, open }: { issue: Issue; open: (n: number) => void }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  const action = useIssueAction(org.id);
  const [title, setTitle] = useState<string | null>(null);
  const items = issue.subIssues ?? [];
  const { done, total } = progress(items);
  const canAdd = can(org, "post") && !issue.parentIssueId && !issue.project?.archived;
  if (!canAdd && !items.length) return null;
  return (
    <section className="ws-parts">
      <strong>
        {t("issues.subtasks")}
        {total > 0 && (
          <small>
            {done}/{total}
          </small>
        )}
      </strong>
      <Progress items={items} />
      <ChildRows items={items} open={open} />
      {canAdd &&
        (title === null ? (
          <Button className="ws-add" variant="bare" onClick={() => setTitle("")}>
            <Icon name="plus" size={16} />
            {t("issues.addSubtask")}
          </Button>
        ) : (
          <Locked when={action.isPending}>
            <form
              className="ws-insert"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || action.isPending) return;
                action.mutate(
                  {
                    type: "create",
                    input: { title: title.trim(), parentIssueId: issue.id, projectId: issue.project?.id },
                  },
                  { onSuccess: () => setTitle(null) },
                );
              }}
            >
              <Input
                size="sm"
                autoFocus
                maxLength={300}
                value={title}
                aria-label={t("issues.addSubtask")}
                placeholder={t("issues.addSubtask")}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    setTitle(null);
                  }
                }}
                onChange={(e) => setTitle(e.target.value)}
              />
              <Button
                type="submit"
                size="sm"
                icon="check"
                variant="primary"
                iconOnly
                aria-label={t("common.save")}
                disabled={!title.trim()}
                loading={action.isPending}
              />
            </form>
          </Locked>
        ))}
    </section>
  );
}
