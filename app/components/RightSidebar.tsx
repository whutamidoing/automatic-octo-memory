"use client";
import FriendsPanel from "./FriendsPanel";
import GroupsWidget from "./GroupsWidget";

export default function RightSidebar() {
  return (
    <aside
      className="fixed right-0 top-0 h-full w-64 flex flex-col gap-6 px-4 py-5 overflow-y-auto z-20"
      style={{ background: "var(--bg)", borderLeft: "1px solid var(--border)" }}
    >
      <FriendsPanel />
      <div style={{ height: 1, background: "var(--border)" }} />
      <GroupsWidget />
    </aside>
  );
}
