import { useChannels, useDms, useIssues } from "@agenteschat/client";
import { Button, Icon } from "@agenteschat/ui";
import { useRouterState } from "@tanstack/react-router";
import { Activity, lazy, type ReactNode, Suspense } from "react";
import { useTranslation } from "react-i18next";
import { LoadingList } from "@/components/Loading";
import { NavToggle, useNavDrawer } from "@/components/NavDrawer";
import { useOrg } from "@/components/org-context";
import { RecentFiles, useRecentFiles } from "@/components/SideColumn";
import { taskRows } from "./tree";
import { useWorkspace, type Workspace } from "./Workspace";

const TaskView = lazy(() => import("./Tasks"));
const Drawer = lazy(() => import("./Drawer"));

export function WorkspaceLinks({ space, count }: { space: Workspace; count: number }) {
  const { t } = useTranslation();
  const nav = useNavDrawer();
  const inTasks = space.tab === "tasks";
  return (
    <div className="ws-links">
      <Button
        variant="bare"
        aria-expanded={space.current?.kind === "inbox"}
        data-ws-toggle=""
        onClick={() => {
          nav?.close();
          space.inbox();
        }}
      >
        <Icon name="inbox" />
        {t("issues.inboxShort")}
        {count > 0 && <small>{count}</small>}
      </Button>
      <Button
        variant="bare"
        aria-pressed={inTasks && space.mine}
        onClick={() => {
          nav?.close();
          space.tasks(true);
        }}
      >
        <Icon name="stageDone" />
        {t("issues.myTasks")}
      </Button>
      <Button
        variant="bare"
        aria-pressed={inTasks && !space.mine}
        onClick={() => {
          nav?.close();
          space.tasks(false);
        }}
      >
        <Icon name="layers" />
        {t("issues.projectTasks")}
      </Button>
    </div>
  );
}

export function ChatTabs() {
  const space = useWorkspace();
  return space?.tab === "chat" ? <Tabs space={space} /> : null;
}
function Tabs({ space }: { space: Workspace }) {
  const { t } = useTranslation();
  const { org, me } = useOrg();
  const issues = useIssues(org.id, "", space.project, { poll: false });
  const rows = taskRows(issues.data ?? [], { mine: space.mine, label: space.label, userId: me.user.id });
  const panel = space.current?.kind === "issue";
  const target =
    rows.find((r) => r.task.number === space.selected) ?? rows.find((r) => r.task.status === "in_progress") ?? rows[0];
  return (
    <div className="ws-tabs">
      <Button variant="bare" aria-pressed={space.tab === "chat"} onClick={() => space.show("chat")}>
        <Icon name="message" size={16} />
        {t("issues.conversation.button")}
      </Button>
      <Button variant="bare" aria-pressed={space.tab === "tasks"} onClick={() => space.show("tasks")}>
        <Icon name="issues" size={16} />
        {t("issues.title")}
        {issues.data && <small>{rows.length}</small>}
      </Button>
      <Button variant="bare" aria-pressed={space.tab === "files"} onClick={() => space.show("files")}>
        <Icon name="file" size={16} />
        {t("drive.files")}
      </Button>
      {target && space.tab !== "files" && (
        <Button
          variant="ghost"
          size="sm"
          className="ws-inspect"
          iconOnly
          icon="sidebar"
          data-ws-toggle=""
          aria-pressed={panel}
          aria-label={t("issues.details")}
          title={t("issues.details")}
          onClick={() => (panel ? space.close() : space.open(target.task.number))}
        />
      )}
    </div>
  );
}

function Files({ channelId }: { channelId: string }) {
  const files = useRecentFiles(channelId);
  return (
    <div className="ws-files">
      {files.pending ? <LoadingList /> : <RecentFiles channelId={channelId} files={files} alone />}
    </div>
  );
}

function WorkPage({ space }: { space: Workspace }) {
  const { org } = useOrg();
  const { t } = useTranslation();
  const match = useRouterState({ select: (s) => s.matches.at(-1) });
  const params = match?.params as { channelId?: string; userId?: string; agentId?: string };
  const channels = useChannels(org.id);
  const dms = useDms(org.id);
  const channel = channels.data?.find((c) => c.id === params.channelId);
  const dm = dms.data?.find((d) => d.with.id === (params.agentId ?? params.userId));
  const channelId = channel?.id ?? dm?.channelId;
  return (
    <main className="shell__main ws-main">
      <header className="channel__header ws-title">
        <NavToggle />
        {!channelId && (
          <Button
            variant="ghost"
            size="sm"
            icon="chevronLeft"
            iconOnly
            aria-label={t("common.back")}
            onClick={() => space.show("chat")}
          />
        )}
        {channel && <Icon name="channel" />}
        <h1>{channel?.name ?? dm?.with.name ?? t("issues.title")}</h1>
      </header>
      {channelId && <Tabs space={space} />}
      <Suspense fallback={<LoadingList />}>
        {space.tab === "tasks" ? <TaskView space={space} /> : channelId && <Files channelId={channelId} />}
      </Suspense>
    </main>
  );
}

export function WorkspaceContent({ children }: { children: ReactNode }) {
  const space = useWorkspace();
  if (!space) return children;
  return (
    <>
      <Activity mode={space.tab === "chat" ? "visible" : "hidden"}>{children}</Activity>
      {space.tab !== "chat" && <WorkPage space={space} />}
      {space.current && (
        <Suspense fallback={null}>
          <Drawer space={space} panel={space.current} />
        </Suspense>
      )}
    </>
  );
}
