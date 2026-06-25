"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import Friend from "@/app/types/friend";
import Avatar from "@/app/components/Avatar";
import PageShell from "@/app/components/PageShell";
import {
  getUsersFriends,
  getUserFriendRequests,
  acceptFriendRequest,
  deleteFriend,
  sendFriendRequest,
} from "@/app/lib/friend";
import { getUsers } from "@/app/lib/user";
import User from "@/app/types/user";

async function safeFetch(fn: () => Promise<any>): Promise<any[]> {
  try {
    const data = await fn();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

type Tab = "friends" | "requests" | "find";

export default function FriendsPage() {
  const { getToken, userId } = useAuth();
  const [tab, setTab] = useState<Tab>("friends");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [requests, setRequests] = useState<Friend[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [pendingSent, setPendingSent] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const token = await getToken();
      const [f, r, u] = await Promise.all([
        safeFetch(() => getUsersFriends(token)),
        safeFetch(() => getUserFriendRequests(token)),
        safeFetch(() => getUsers()),
      ]);
      setFriends(f);
      setRequests(r);
      // Exclude self and existing friends/requests from discover
      const friendIds = new Set([
        ...f.map((fr: Friend) => fr.otherUser?.id),
        ...r.map((fr: Friend) => fr.otherUser?.id),
        userId,
      ]);
      setAllUsers(u.filter((u: User) => !friendIds.has(u.id)));
      setLoading(false);
    })();
  }, [userId]);

  async function handleAccept(req: Friend) {
    if (!userId) return;
    try {
      const token = await getToken();
      await acceptFriendRequest({ receiverId: userId, status: "ACCEPTED" }, req.id, token);
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
      setFriends((prev) => [...prev, { ...req, status: "ACCEPTED" }]);
    } catch (e) { console.error(e); }
  }

  async function handleDecline(req: Friend) {
    try {
      const token = await getToken();
      await deleteFriend(req.id, token);
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
    } catch {
      setRequests((prev) => prev.filter((r) => r.id !== req.id));
    }
  }

  async function handleRemove(friend: Friend) {
    try {
      const token = await getToken();
      await deleteFriend(friend.id, token);
      setFriends((prev) => prev.filter((f) => f.id !== friend.id));
    } catch (e) { console.error(e); }
  }

  async function handleAdd(user: User) {
    try {
      const token = await getToken();
      await sendFriendRequest({ receiverId: user.id, status: "PENDING" }, token);
      setPendingSent((prev) => new Set([...prev, user.id]));
    } catch (e) { console.error(e); }
  }

  const filteredUsers = allUsers.filter((u) =>
    u.userName.toLowerCase().includes(search.toLowerCase())
  );

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "friends", label: "Friends", count: friends.length },
    { key: "requests", label: "Requests", count: requests.length || undefined },
    { key: "find", label: "Find people" },
  ];

  return (
    <PageShell title="Friends">
      {/* Tabs */}
      <div className="flex gap-1 mb-5 border-b border-muted/20">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-px ${
              tab === t.key
                ? "border-primary text-primary"
                : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t.label}
            {t.count !== undefined && (
              <span className="ml-1.5 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted/10 animate-pulse" />
          ))}
        </div>
      ) : tab === "friends" ? (
        friends.length === 0 ? (
          <Empty message="No friends yet. Use 'Find people' to connect!" />
        ) : (
          <div className="flex flex-col gap-2">
            {friends.map((f) => (
              <FriendRow
                key={f.id}
                userName={f.otherUser?.userName ?? "Unknown"}
                profileImg={f.otherUser?.profileImg}
                since={f.createdAt}
                action={
                  <button
                    onClick={() => handleRemove(f)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-muted/20 text-muted hover:bg-muted/10 transition-colors"
                  >
                    Remove
                  </button>
                }
              />
            ))}
          </div>
        )
      ) : tab === "requests" ? (
        requests.length === 0 ? (
          <Empty message="No pending friend requests." />
        ) : (
          <div className="flex flex-col gap-2">
            {requests.map((req) => (
              <FriendRow
                key={req.id}
                userName={req.otherUser?.userName ?? "Unknown"}
                profileImg={req.otherUser?.profileImg}
                action={
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAccept(req)}
                      className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleDecline(req)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-muted/20 text-muted hover:bg-muted/10 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                }
              />
            ))}
          </div>
        )
      ) : (
        <div className="flex flex-col gap-4">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by username…"
            className="w-full px-4 py-2.5 text-sm rounded-xl border border-muted/20 bg-background text-foreground focus:outline-none focus:border-primary"
          />
          {filteredUsers.length === 0 ? (
            <Empty message="No users found." />
          ) : (
            <div className="flex flex-col gap-2">
              {filteredUsers.map((u) => (
                <FriendRow
                  key={u.id}
                  userName={u.userName}
                  action={
                    pendingSent.has(u.id) ? (
                      <span className="text-xs text-muted px-3 py-1.5">Sent</span>
                    ) : (
                      <button
                        onClick={() => handleAdd(u)}
                        className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity"
                      >
                        Add friend
                      </button>
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}
    </PageShell>
  );
}

function FriendRow({
  userName,
  profileImg,
  since,
  action,
}: {
  userName: string;
  profileImg?: string;
  since?: Date;
  action: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl border border-muted/20 bg-background">
      <Avatar userName={userName} profileImg={profileImg} size="md" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-foreground">{userName}</p>
        {since && (
          <p className="text-xs text-muted">
            Friends since {new Date(since).toLocaleDateString()}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

function Empty({ message }: { message: string }) {
  return <p className="text-sm text-muted text-center py-12">{message}</p>;
}
