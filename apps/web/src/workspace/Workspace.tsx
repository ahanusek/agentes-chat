import { useRouterState } from "@tanstack/react-router";
import { createContext, type ReactNode, useContext, useState } from "react";
import { useWebLayout } from "@/app/layout";
import "./workspace.css";

export type Panel = { kind: "inbox" } | { kind: "issue"; number: number; talk?: { at?: string } };
type Tab = "chat" | "tasks" | "files";

function useWorkspaceState() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [place, setPlace] = useState(path);
  const [tab, setTab] = useState<Tab>("chat");
  const [board, setBoard] = useState(false);
  const [mine, setMine] = useState(false);
  const [label, setLabel] = useState("");
  const [project, setProject] = useState("");
  const [history, setHistory] = useState<Panel[]>([]);
  const [selected, select] = useState<number>();
  const current = history.at(-1);
  function close() {
    setHistory([]);
  }
  function show(next: Tab) {
    setTab(next);
    if (next === "files") close();
  }
  if (path !== place) {
    setPlace(path);
    setTab("chat");
    close();
  }
  function tasks(onlyMine: boolean) {
    setMine(onlyMine);
    setLabel("");
    setProject("");
    show("tasks");
    close();
  }
  function open(number: number, talk?: { at?: string }) {
    select(number);
    setHistory([{ kind: "issue", number, talk }]);
  }
  function child(number: number, parent?: number) {
    const stack: Panel[] = parent ? [{ kind: "issue", number: parent }] : history;
    setHistory([...stack, { kind: "issue", number }]);
  }
  function back() {
    setHistory(history.slice(0, -1));
  }
  function inbox() {
    if (current?.kind === "inbox") close();
    else setHistory([{ kind: "inbox" }]);
  }
  return {
    tab,
    show,
    board,
    setBoard,
    mine,
    setMine,
    project,
    setProject,
    label,
    setLabel,
    tasks,
    current,
    selected,
    open,
    child,
    inbox,
    back,
    close,
    previous: history.at(-2),
  };
}
export type Workspace = ReturnType<typeof useWorkspaceState>;
const Context = createContext<Workspace | null>(null);
export const useWorkspace = () => useContext(Context);

export function WorkspaceShell({ children, focused }: { children: ReactNode; focused: boolean }) {
  const web = useWebLayout();
  if (focused || !web) return <div className="shell">{children}</div>;
  return <WebShell>{children}</WebShell>;
}
function WebShell({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceState();
  return (
    <Context.Provider value={workspace}>
      <div className="shell web-space">{children}</div>
    </Context.Provider>
  );
}
