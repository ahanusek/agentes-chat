import {
  type Issue,
  type IssueStatus,
  useIssueAction,
  useIssueColumns,
  useIssueProjects,
  useIssues,
} from "@agenteschat/client";
import { dueLabel } from "@agenteschat/client/lib/format";
import { can } from "@agenteschat/client/lib/permissions";
import { Button, EmptyState, Icon, Menu, MenuItem } from "@agenteschat/ui";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ErrorState, LoadingList } from "@/components/Loading";
import { useOrg } from "@/components/org-context";
import { STATUS_ICON, STATUSES, useStageName } from "@/lib/issues";
import { AssigneeFaces } from "@/pages/IssueAssignees";
import { NewIssueDialog } from "@/pages/NewIssueDialog";
import { ChildRows, Progress } from "./Subtasks";
import { progress, type TaskRow, taskRows } from "./tree";
import type { Workspace } from "./Workspace";
import "./tasks.css";

const listOrder: IssueStatus[] = ["in_progress", "in_review", "todo", "done", "canceled"];

export default function Tasks({ space: w }: { space: Workspace }) {
  const { t } = useTranslation();
  const { org, me } = useOrg();
  const columns = useIssueColumns(org.id);
  const projects = useIssueProjects(org.id);
  const query = useIssues(org.id, "", w.project);
  const all = query.data ?? [];
  const rows = taskRows(all, { mine: w.mine, label: w.label, userId: me.user.id });
  const [expanded, setExpanded] = useState<Set<string>>();
  const [folded, setFolded] = useState<IssueStatus[]>([]);
  const [creating, create] = useState(false);
  const [dragged, drag] = useState<Issue>();
  const [target, over] = useState<IssueStatus>();
  const action = useIssueAction(org.id);
  const name = useStageName();
  const labels = [...new Set(all.flatMap((i) => i.labels))].sort();
  const project = projects.data?.projects.find((p) => p.id === w.project);
  const adds = can(org, "post") && !project?.archived;
  const first = rows.find((r) => r.children.length);
  const open = expanded ?? new Set(first ? [first.task.id] : []);
  function toggle(id: string) {
    const next = new Set(open);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpanded(next);
  }
  function move(i: Issue, status: IssueStatus) {
    if (status !== i.status && can(org, "post"))
      action.mutate({ type: "update", id: i.id, patch: { status, boardRank: -Date.now() } });
  }
  const groups = w.board ? STATUSES : listOrder;
  return (
    <section className="ws-tasks" aria-label={t("issues.title")}>
      <div className="ws-tools">
        <div className="ws-switch">
          <Button variant="bare" aria-pressed={!w.board} onClick={() => w.setBoard(false)}>
            <Icon name="list" size={16} />
            {t("issues.list")}
          </Button>
          <Button
            variant="bare"
            aria-pressed={w.board}
            onClick={() => {
              w.setBoard(true);
              w.close();
            }}
          >
            <Icon name="grid" size={16} />
            {t("issues.board")}
          </Button>
        </div>
        <div className="ws-filter">
          <Button variant="bare" aria-pressed={w.mine} onClick={() => w.setMine(!w.mine)}>
            <Icon name="person" size={16} />
            {t("threads.mine")}
          </Button>
          <Menu
            label={t("issues.labelFilter")}
            trigger={
              <Button variant="bare" aria-pressed={!!w.label}>
                <Icon name="filter" size={16} />
                <span>{w.label || t("issues.labelFilter")}</span>
                <Icon name="chevronDown" size={14} />
              </Button>
            }
          >
            <MenuItem onSelect={() => w.setLabel("")}>{t("notifications.filter.all")}</MenuItem>
            {labels.map((l) => (
              <MenuItem key={l} onSelect={() => w.setLabel(l)}>
                {l}
              </MenuItem>
            ))}
          </Menu>
          <Menu
            label={t("issues.projects.label")}
            trigger={
              <Button
                variant="bare"
                aria-label={t("issues.projects.label")}
                title={t("issues.projects.label")}
                aria-pressed={!!w.project}
              >
                <Icon name="layers" size={16} />
                {project?.name}
              </Button>
            }
          >
            <MenuItem
              onSelect={() => {
                w.setProject("");
                w.setLabel("");
              }}
            >
              {t("issues.projects.all")}
            </MenuItem>
            {projects.data?.projects.map((p) => (
              <MenuItem
                key={p.id}
                onSelect={() => {
                  w.setProject(p.id);
                  w.setLabel("");
                }}
              >
                {p.name}
              </MenuItem>
            ))}
          </Menu>
        </div>
        {adds && (
          <Button className="ws-new" variant="bare" onClick={() => create(true)}>
            <Icon name="plus" size={16} />
            {t("issues.new")}
          </Button>
        )}
      </div>
      {query.isLoading ? (
        <LoadingList />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : !rows.length ? (
        <EmptyState
          size="panel"
          icon="issues"
          title={w.mine || w.label ? t("issues.noResults") : t("issues.projects.empty")}
          actions={
            <Button variant="ghost" asChild>
              <Link to="/org/$orgId/issues" params={{ orgId: org.id }}>
                {t("issues.projects.all")}
              </Link>
            </Button>
          }
        />
      ) : (
        <div className={w.board ? "ws-board" : "ws-list"}>
          {groups.map((status) => {
            const tasks = rows.filter((r) => r.task.status === status);
            if (!tasks.length && (!w.board || status === "canceled")) return null;
            const closed = !w.board && folded.includes(status);
            return (
              <section
                key={status}
                aria-label={name(status)}
                data-over={target === status}
                onDragOver={(e) => {
                  if (dragged) {
                    e.preventDefault();
                    over(status);
                  }
                }}
                onDrop={(e) => {
                  if (dragged) {
                    e.preventDefault();
                    move(dragged, status);
                    over(undefined);
                    drag(undefined);
                  }
                }}
              >
                <div className="ws-heading">
                  <Button
                    variant="bare"
                    aria-expanded={!closed}
                    disabled={w.board}
                    onClick={() => setFolded(closed ? folded.filter((s) => s !== status) : [...folded, status])}
                  >
                    {!w.board && <Icon name={closed ? "chevronRight" : "chevronDown"} size={14} />}
                    <State status={status} />
                    {name(status)}
                    <small>{tasks.length}</small>
                  </Button>
                  {adds && status === "todo" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      iconOnly
                      icon="plus"
                      aria-label={t("issues.new")}
                      onClick={() => create(true)}
                    />
                  )}
                </div>
                {!closed &&
                  tasks.map((row) => (
                    <Task
                      key={row.task.id}
                      row={row}
                      space={w}
                      expanded={open.has(row.task.id)}
                      toggle={() => toggle(row.task.id)}
                      move={(status) => move(row.task, status)}
                      drag={(i) => {
                        drag(i);
                        over(undefined);
                      }}
                    />
                  ))}
              </section>
            );
          })}
        </div>
      )}
      <NewIssueDialog
        open={creating}
        initialAssignees={w.mine ? [{ type: "person", id: me.user.id }] : []}
        initialLabel={w.label}
        projectId={project?.id ?? null}
        columns={columns.data ?? []}
        columnId={null}
        onClose={() => create(false)}
      />
    </section>
  );
}

function State({ status }: { status: IssueStatus }) {
  return (
    <span className="ws-state" data-status={status}>
      <Icon name={STATUS_ICON[status]} size={18} />
    </span>
  );
}

function Task({
  row,
  space: w,
  expanded,
  toggle,
  move,
  drag,
}: {
  row: TaskRow;
  space: Workspace;
  expanded: boolean;
  toggle: () => void;
  move: (status: IssueStatus) => void;
  drag: (i?: Issue) => void;
}) {
  const { t, i18n } = useTranslation();
  const { org } = useOrg();
  const { task: i, children } = row;
  const { done, total } = progress(children);
  const selected = w.current?.kind === "issue" && w.current.number === i.number;
  const name = useStageName();
  const status = (
    <Menu
      label={t("issues.column")}
      trigger={
        <Button
          variant="bare"
          disabled={!can(org, "post")}
          aria-label={t("issues.open", { number: i.number, title: name(i.status) })}
          title={name(i.status)}
        >
          <State status={i.status} />
        </Button>
      }
    >
      {STATUSES.map((s) => (
        <MenuItem key={s} leading={<State status={s} />} onSelect={() => move(s)}>
          {name(s)}
        </MenuItem>
      ))}
    </Menu>
  );
  const fold =
    children.length > 0 ? (
      <Button
        variant="bare"
        className="ws-expand"
        aria-expanded={expanded}
        aria-label={t("issues.subIssues", { count: children.length })}
        onClick={toggle}
      >
        <Icon name={expanded ? "chevronDown" : "chevronRight"} size={14} />
        {w.board && (
          <>
            {t("issues.subtasks")}
            <small>
              {done}/{total}
            </small>
          </>
        )}
      </Button>
    ) : null;
  const faces = i.assignees.length > 0 ? <AssigneeFaces size="xs" max={2} all={i.assignees} /> : null;
  const label = i.labels[0];
  return (
    <article className="ws-task" data-selected={selected}>
      <fieldset
        className="ws-task-line"
        aria-label={i.title}
        draggable={w.board && can(org, "post")}
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", String(i.number));
          drag(i);
        }}
        onDragEnd={() => drag()}
      >
        {!w.board && (fold ?? <span className="ws-expand" />)}
        <small className="ws-number">#{i.number}</small>
        {w.board && label && <span className="ws-chip">{label}</span>}
        {!w.board && status}
        <Button className="ws-task-title" variant="bare" aria-current={selected} onClick={() => w.open(i.number)}>
          {i.title}
          {!w.board && total > 0 && (
            <small>
              {done}/{total}
            </small>
          )}
        </Button>
        {w.board && fold}
        {w.board && <Progress items={children} />}
        {w.board && expanded && <ChildRows items={children} open={(n) => w.child(n, i.number)} />}
        <div className="ws-facts">
          <span
            className="ws-priority"
            data-level={i.priority}
            title={t(`issues.priority.${i.priority}`)}
            aria-label={t(`issues.priority.${i.priority}`)}
            role="img"
          >
            <i />
            <i />
            <i />
          </span>
          {i.dueDate && (
            <time dateTime={i.dueDate}>
              {w.board && <Icon name="calendar" size={14} />}
              {dueLabel(t, i18n.language, i.dueDate)}
            </time>
          )}
          {w.board && (
            <>
              <Button variant="bare" aria-label={t("issues.openConversation")} onClick={() => w.open(i.number, {})}>
                <Icon name="message" size={14} />
                {i.conversation?.count ?? 0}
              </Button>
              <span className="spacer" />
              {status}
            </>
          )}
          {faces}
        </div>
      </fieldset>
      {!w.board && expanded && <ChildRows items={children} open={(n) => w.child(n, i.number)} />}
    </article>
  );
}
