"use client";
import PageShell from "@/app/components/PageShell";
import MessageCard from "@/app/components/MessageCard";
import { useEffect, useState } from "react";
import Friend from "../types/friend";
import { getUsersFriends } from "../lib/friend";
import { getToken, useAuth } from "@clerk/nextjs";
import { getConversations } from "../lib/conversation";
import { convertReusedFlightRouterStateToRouteTree } from "next/dist/client/components/segment-cache/cache";

type Tab = "friends" | "all";

export default function MessagesPage() {
  const { userId } = useAuth();
  const [friends, setFriends] = useState<Friend[]>();
  const [conversations, setConversations] = useState<any>();
  const [fetchActivity, setFetchActivity] = useState<boolean>(true);
  const [tab, setTab] = useState<Tab>("friends");
  const tabs: { key: Tab; label: string }[] = [
    { key: "all", label: "All" },
    { key: "friends", label: "Friends" },
  ];
  const [loading, setLoading] = useState(true);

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

  async function fetchConversations() {
    try {
      const token = await getToken();
      const conversationsData = await getConversations(token);
      if (!conversationsData) {
        setFetchActivity(false);
        throw new Error("getConversations err");
      }
      setConversations(conversationsData);
      setLoading(false);
    } catch (e) {
      console.log(e);
    }
  }

  useEffect(() => {
    fetchFriends();
    fetchConversations();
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
        {loading ? (
          <div className="flex flex-col gap-3 w-full">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-2xl animate-pulse"
                style={{ background: "var(--bg-subtle)" }}
              />
            ))}
          </div>
        ) : tab === "all" ? (
          conversations.map((conversation: any) => {
            const otherUser = conversation.participants.find(
              (participant: any) => participant.participantId !== userId,
            );
            console.log(otherUser);

            return (
              <div key={conversation.id}>
                {MessageCard(
                  otherUser.participantId,
                  otherUser.participant.userName,
                  otherUser.participant.profileImg,
                  conversation.id,
                )}
              </div>
            );
          })
        ) : friends ? (
          friends.map((friend) => (
            <div key={friend.otherUser.id} className="w-full">
              {MessageCard(
                friend.otherUser.id,
                friend.otherUser.userName,
                friend.otherUser.profileImg,
                undefined,
              )}
            </div>
          ))
        ) : fetchActivity ? (
          "..."
        ) : (
          "You have no friends"
        )}
      </div>
    </PageShell>
  );
}
