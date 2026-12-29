import {
  type AppNotification,
  type Issue,
  useAiStatus,
  useIssue,
  useIssueAction,
  useNotificationAction,
  useNotifications,
} from "@agenteschat/client";
import { webUrl } from "@agenteschat/client/lib/guards";
import { can } from "@agenteschat/client/lib/permissions";
import { Button, CloseButton, DatePicker, EmptyState, Icon, Input, Select } from "@agenteschat/ui";
import { Link } from "@tanstack/react-router";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSavedFlash } from "@/components/EditInPlace";
import { ErrorState, LoadingList } from "@/components/Loading";
import { useNotificationOpener } from "@/components/NotificationOpen";
import { useOrg } from "@/components/org-context";
import { TaskConversation } from "@/components/TaskConversation";
import { AssigneesField } from "@/pages/IssueAssignees";
import { IssueDeleteProvider } from "@/pages/IssueDelete";
import { IssueDescription, IssueMore, IssueTitle, useIssueFields } from "@/pages/IssuePage";
import { InboxItemRow } from "@/pages/NotificationsPage";
import { useIssueRealtime } from "@/realtime/context";
import { Subtasks } from "./Subtasks";
import type { Panel, Workspace } from "./Workspace";
import "./drawer.css";

export default function Drawer({ space: w, panel }: { space: Workspace; panel: Panel }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  const ref = useRef<HTMLElement>(null);
  const close = useRef(w.close);
  close.current = w.close;
  const number = panel.kind === "issue" ? panel.number : 0;
  const query = useIssue(org.id, number, number > 0);
  const issue = query.data;
  const [unread, filter] = useState(false);
  const [talk, setTalk] = useState(false);
  const [place, visit] = useState<Panel>();
  if (panel !== place) {
    visit(panel);
    setTalk(panel.kind === "issue" && !!panel.talk);
  }
  useEffect(() => {
    const trigger = document.activeElement;
    const overlay = '[aria-modal="true"],[role="menu"],[role="listbox"]';
    const dismiss = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || document.querySelector(overlay)) return;
      if (document.activeElement instanceof HTMLElement && document.activeElement.closest("[data-inplace]")) {
        document.activeElement.blur();
        return;
      }
      close.current();
    };
    const away = (e: MouseEvent) => {
      const el = e.target;
      if (
        !(el instanceof Element) ||
        !el.closest(".web-space") ||
        ref.current?.contains(el) ||
        el.closest(`[data-ws-toggle],.ws-task,${overlay}`)
      )
        return;
      close.current();
    };
    window.addEventListener("keydown", dismiss);
    document.addEventListener("click", away);
    return () => {
      window.removeEventListener("keydown", dismiss);
      document.removeEventListener("click", away);
      if (trigger instanceof HTMLElement && trigger.isConnected && document.activeElement === document.body)
        trigger.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    if (panel) ref.current?.focus({ preventScroll: true });
  }, [panel]);
  const inbox = panel.kind === "inbox";
  const name = t(inbox ? "issues.inboxShort" : issue?.parentIssueId ? "issues.subtask" : "issues.details");
  return (
    <aside ref={ref} className="ws-drawer" aria-label={name} tabIndex={-1}>
      <IssueDeleteProvider onDeleted={w.back}>
        <header className="ws-drawer-head">
          {w.previous && (
            <Button
              variant="ghost"
              size="sm"
              icon="chevronLeft"
              iconOnly
              aria-label={t("common.back")}
              onClick={w.back}
            />
          )}
          {inbox ? (
            <strong>
              <Icon name="inbox" />
              {name}
            </strong>
          ) : (
            <>
              <Button variant="bare" aria-pressed={!talk} onClick={() => setTalk(false)}>
                {t("issues.tabs.details")}
              </Button>
              <Button variant="bare" aria-pressed={talk} onClick={() => setTalk(true)}>
                <Icon name="message" size={16} />
                {t("issues.conversation.button")}
              </Button>
            </>
          )}
          <span className="spacer" />
          {inbox ? (
            <Link
              className="ws-full"
              to="/org/$orgId/notifications"
              params={{ orgId: org.id }}
              aria-label={t("notifications.title")}
              onClick={w.close}
            >
              <Icon name="external" size={16} />
            </Link>
          ) : (
            issue && <IssueMore issue={issue} />
          )}
          <CloseButton onClick={w.close} />
        </header>
        {inbox ? (
          <Inbox space={w} unread={unread} filter={filter} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : !issue ? (
          <LoadingList />
        ) : talk ? (
          <TaskConversation key={number} issue={issue} focusMessageId={panel.talk?.at} onClose={() => setTalk(false)} />
        ) : (
          <Detail key={number} issue={issue} space={w} />
        )}
      </IssueDeleteProvider>
    </aside>
  );
}

function Inbox({ space: w, unread, filter }: { space: Workspace; unread: boolean; filter: (v: boolean) => void }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  const list = useNotifications(org.id, unread ? "unread" : "all");
  const action = useNotificationAction(org.id);
  const open = useNotificationOpener();
  const ai = useAiStatus(org.id);
  function visit(n: AppNotification) {
    if (n.readAt === null) action.mutate({ type: "read", item: n, read: true });
    if (n.source.issueNumber != null) {
      w.child(n.source.issueNumber);
      return;
    }
    w.show("chat");
    w.close();
    open(n, org.id, { ai: ai.data });
  }
  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  return (
    <div className="ws-inbox">
      <div className="ws-switch">
        <Button variant="bare" aria-pressed={!unread} onClick={() => filter(false)}>
          {t("notifications.filter.all")}
        </Button>
        <Button variant="bare" aria-pressed={unread} onClick={() => filter(true)}>
          {t("notifications.filter.unread")}
        </Button>
      </div>
      {list.isLoading ? (
        <LoadingList />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState
          size="panel"
          icon="inbox"
          title={t(unread ? "notifications.noneUnread" : "notifications.calmTitle")}
        />
      ) : (
        items.map((n) => <InboxItemRow key={n.id} n={n} onOpen={visit} />)
      )}
      {list.hasNextPage && (
        <Button loading={list.isFetchingNextPage} onClick={() => void list.fetchNextPage()}>
          {t("notifications.more")}
        </Button>
      )}
    </div>
  );
}

function Detail({ issue: i, space: w }: { issue: Issue; space: Workspace }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  useIssueRealtime(org.id, i);
  const fields = useIssueFields(i);
  const [saved, flash] = useSavedFlash();
  const previous = w.previous;
  function field(name: string, control: ReactNode) {
    return (
      <div>
        <span>{name}</span>
        {control}
      </div>
    );
  }
  return (
    <div className="ws-detail">
      <div className="ws-ref">
        {previous?.kind === "issue" && (
          <Button variant="bare" onClick={w.back}>
            #{previous.number} <Icon name="chevronRight" size={14} />
          </Button>
        )}
        {i.parentIssueId && t("issues.subtask")} #{i.number}
        {saved && <span role="status">{t("common.saved")}</span>}
      </div>
      <IssueTitle issue={i} onSaved={flash} />
      <IssueDescription issue={i} hasFiles={false} onSaved={flash} />
      <div className="ws-fields">
        {field(
          t("issues.column"),
          <Select
            size="sm"
            value={fields.column.value}
            options={fields.column.options}
            onValueChange={fields.column.onChange}
            placeholder={fields.column.placeholder}
            aria-label={t("issues.column")}
          />,
        )}
        {field(t("issues.form.assignee"), <AssigneesField {...fields.who} />)}
        {field(
          t("issues.form.priority"),
          <Select
            size="sm"
            value={fields.priority.value}
            options={fields.priority.options}
            onValueChange={fields.priority.onChange}
            aria-label={t("issues.form.priority")}
          />,
        )}
        {field(t("issues.due"), <DatePicker size="sm" short {...fields.due} aria-label={t("issues.due")} />)}
        {field(t("issues.labelFilter"), <Labels issue={i} />)}
        {i.project && field(t("issues.projects.label"), <span>{i.project.name}</span>)}
      </div>
      <Subtasks issue={i} open={(n) => w.child(n)} />
      {(i.artifacts.length > 0 || i.pullRequests.length > 0 || i.githubUrl) && (
        <div className="ws-related">
          <strong>{t("issues.links")}</strong>
          {i.pullRequests.map((pr) => (
            <a key={pr.url} href={webUrl(pr.url)} target="_blank" rel="noopener noreferrer">
              {t("issues.pr", { number: pr.number })}
            </a>
          ))}
          {i.githubUrl && (
            <a href={webUrl(i.githubUrl)} target="_blank" rel="noopener noreferrer">
              {i.githubUrl}
            </a>
          )}
          {i.artifacts.map((file) => (
            <Link key={file.id} to="/org/$orgId/drive" params={{ orgId: org.id }} search={{ open: file.id }}>
              {file.title}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Labels({ issue }: { issue: Issue }) {
  const { t } = useTranslation();
  const { org } = useOrg();
  const action = useIssueAction(org.id);
  const [edit, set] = useState<string | null>(null);
  const text = issue.labels.join(", ");
  if (edit === null)
    return (
      <Button
        variant="bare"
        disabled={!can(org, "post")}
        className="ws-labels"
        aria-label={t("issues.labelFilter")}
        onClick={() => set(text)}
      >
        {text || t("issues.addField")}
      </Button>
    );
  const labels = [
    ...new Set(
      edit
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean),
    ),
  ];
  const invalid = labels.length > 20 || labels.some((v) => v.length > 40);
  return (
    <form
      className="ws-insert"
      onSubmit={(e) => {
        e.preventDefault();
        if (invalid || action.isPending) return;
        action.mutate({ type: "update", id: issue.id, patch: { labels } }, { onSuccess: () => set(null) });
      }}
    >
      <Input
        size="sm"
        autoFocus
        aria-label={t("issues.labelFilter")}
        invalid={invalid}
        value={edit}
        onChange={(e) => set(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            set(null);
          }
        }}
      />
      <Button
        size="sm"
        iconOnly
        icon="check"
        type="submit"
        disabled={invalid}
        loading={action.isPending}
        aria-label={t("common.save")}
      />
    </form>
  );
}
