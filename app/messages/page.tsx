"use client";
import PageShell from "@/app/components/PageShell";
import MessageCard from "@/app/components/MessageCard";
import { useState } from "react";

type Tab = "friends" | "all";

export default function MessagesPage() {
  const [tab, setTab] = useState<Tab>("friends");
  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "friends", label: "Friends" },
  ];

  return (
    <PageShell title="Messages">
      <div
        className="flex gap-1 mb-5"
        style={{ borderBottom: "1px solid var(--border)" }}
      >
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className="px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors"
            style={{
              borderColor: tab === t.key ? "var(--primary)" : "transparent",
              color: tab === t.key ? "var(--primary)" : "var(--fg-muted)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        className="rounded-2xl flex flex-col items-center justify-center py-24 px-8 text-center"
        style={{
          background: "var(--bg-subtle)",
          border: "1px solid var(--border)",
        }}
      >
        <MessageCard />
      </div>
    </PageShell>
  );
}
