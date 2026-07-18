"use client";
import PageShell from "@/app/components/PageShell";
import MessageCard from "@/app/components/MessageCard";
import { useEffect, useState } from "react";
import Friend from "../types/friend";
import { getUsersFriends } from "../lib/friend";
import { getToken, useAuth } from "@clerk/nextjs";

type Tab = "friends" | "all";

export default function MessagesPage() {
  const [friends, setFriends] = useState<Friend[]>();
  const [fetchActivity, setFetchActivity] = useState<boolean>(true);
  const [tab, setTab] = useState<Tab>("friends");
  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "friends", label: "Friends" },
  ];

  async function fetchFriends() {
    try {
      const token = await getToken();
      const friendData = await getUsersFriends(token);
      if (!friendData) {
        setFetchActivity(false);
        throw new Error("getUsersFriends err");
      }
      setFriends(friendData);
    } catch (e) {
      console.log(e);
    }
  }

  useEffect(() => {
    fetchFriends();
  }, []);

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

      <div className="flex flex-col items-center justify-center">
        {friends
          ? friends.map((friend) => (
              <div key={friend.otherUser.id} className="w-full">
                {MessageCard(
                  friend.otherUser.id,
                  friend.otherUser.userName,
                  friend.otherUser.profileImg,
                )}
              </div>
            ))
          : fetchActivity
            ? "..."
            : "You have no friends"}
      </div>
    </PageShell>
  );
}
