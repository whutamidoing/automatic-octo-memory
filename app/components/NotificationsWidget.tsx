"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import Avatar from "@/app/components/Avatar";
import {
  getUserFriendRequests,
  acceptFriendRequest,
  deleteFriend,
} from "@/app/lib/friend";
import { getGroups, getUserMemberships } from "@/app/lib/group";
import Friend from "@/app/types/friend";
import Group from "@/app/types/group";

type FriendNotif = {
  id: string;
  kind: "friend_request" | "friend_accepted";
  userName: string;
  profileImg?: string;
  time: Date;
  read: boolean;
  meta: Friend;
};

type GroupNotif = {
  id: string;
  kind: "group_post";
  groupId: number;
  groupName: string;
  groupImg?: string;
  read: boolean;
};

function timeAgo(date: Date | string | null | undefined) {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  const s = Math.floor((Date.now() - d.getTime()) / 1000);
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function NotificationsWidget() {
  const { getToken, userId } = useAuth();
  const [friendNotifs, setFriendNotifs] = useState<FriendNotif[]>([]);
  const [groupNotifs, setGroupNotifs] = useState<GroupNotif[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const token = await getToken();

        // ── Friend requests ──────────────────────────────────────────────────
        let requests: Friend[] = [];
        try {
          const data = await getUserFriendRequests(token);
          requests = Array.isArray(data) ? data : [];
        } catch {}

        const fNotifs: FriendNotif[] = requests
          .filter((req: any) => !(req.isSender || req.senderId === userId))
          .map((req) => ({
            id: `friend_req_${req.id}`,
            kind: "friend_request" as const,
            userName: req.otherUser?.userName ?? "Someone",
            profileImg: req.otherUser?.profileImg,
            time: new Date(req.createdAt),
            read: false,
            meta: req,
          }));
        setFriendNotifs(fNotifs);

        // ── Groups with recent posts (joined groups) ─────────────────────────
        try {
          const [all, joined] = await Promise.allSettled([
            getGroups(token),
            getUserMemberships(userId, token),
          ]);
          const allGroups: Group[] = all.status === "fulfilled" && Array.isArray(all.value) ? all.value : [];
          const joinedIds = new Set(
            (joined.status === "fulfilled" && Array.isArray(joined.value) ? joined.value : []).map((g: Group) => g.id)
          );
          // Show joined groups as "new activity" indicators
          const gNotifs: GroupNotif[] = allGroups
            .filter((g) => joinedIds.has(g.id) && g.id)
            .slice(0, 3)
            .map((g) => ({
              id: `group_post_${g.id}`,
              kind: "group_post" as const,
              groupId: g.id!,
              groupName: g.groupName ?? "Unnamed Group",
              groupImg: g.groupImg ?? undefined,
              read: false,
            }));
          setGroupNotifs(gNotifs);
        } catch {}
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  async function handleAccept(notif: FriendNotif) {
    if (!userId) return;
    try {
      const token = await getToken();
      await acceptFriendRequest({ receiverId: userId, status: "ACCEPTED" }, notif.meta.id, token);
      setFriendNotifs((prev) =>
        prev.map((n) =>
          n.id === notif.id ? { ...n, kind: "friend_accepted", read: true } : n
        )
      );
    } catch (e) { console.error(e); }
  }

  async function handleDecline(notif: FriendNotif) {
    try {
      const token = await getToken();
      await deleteFriend(notif.meta.id, token);
    } catch {}
    setFriendNotifs((prev) => prev.filter((n) => n.id !== notif.id));
  }

  function markRead(id: string) {
    setFriendNotifs((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    setGroupNotifs((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
  }

  function markAllRead() {
    setFriendNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
    setGroupNotifs((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  const unread = friendNotifs.filter((n) => !n.read).length + groupNotifs.filter((n) => !n.read).length;
  const hasAny = friendNotifs.length > 0 || groupNotifs.length > 0;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--fg-muted)" }}>
            Notifications
          </p>
          {unread > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold" style={{ background: "var(--primary)", color: "var(--primary-fg)" }}>
              {unread}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button onClick={markAllRead} className="text-[10px] hover:underline" style={{ color: "var(--primary)" }}>
              Mark all read
            </button>
          )}
          <Link href="/notifications" className="text-[10px] hover:underline" style={{ color: "var(--fg-muted)" }}>
            See all
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col gap-2">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-14 rounded-xl animate-pulse" style={{ background: "var(--bg-subtle)" }} />
          ))}
        </div>
      ) : !hasAny ? (
        <div className="text-center py-4">
          <p className="text-lg mb-1">🔔</p>
          <p className="text-xs" style={{ color: "var(--fg-subtle)" }}>No notifications yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">

          {/* ── Friend requests ── */}
          {friendNotifs.map((notif) => (
            <div
              key={notif.id}
              onClick={() => markRead(notif.id)}
              className="p-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                background: notif.read ? "transparent" : "var(--primary-subtle)",
                border: `1px solid ${notif.read ? "var(--border)" : "var(--primary)"}`,
              }}
            >
              <div className="flex items-start gap-2">
                <div className="relative flex-shrink-0">
                  <Avatar userName={notif.userName} profileImg={notif.profileImg} size="sm" />
                  {!notif.read && (
                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                      style={{ background: "var(--primary)", border: "1.5px solid var(--bg)" }} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs leading-snug" style={{ color: "var(--fg)" }}>
                    <span className="font-semibold">@{notif.userName}</span>{" "}
                    {notif.kind === "friend_accepted" ? "is now your friend." : "sent you a friend request."}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: "var(--fg-subtle)" }}>
                    {timeAgo(notif.time)}
                  </p>
                  {notif.kind === "friend_request" && (
                    <div className="flex gap-1.5 mt-1.5">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleAccept(notif); }}
                        className="text-[10px] px-2.5 py-1 rounded-md font-medium transition-opacity hover:opacity-90"
                        style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
                      >
                        Accept
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDecline(notif); }}
                        className="text-[10px] px-2.5 py-1 rounded-md font-medium transition-opacity hover:opacity-80"
                        style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg-muted)" }}
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* ── Group activity ── */}
          {groupNotifs.map((notif) => (
            <Link
              key={notif.id}
              href={`/groups/${notif.groupId}`}
              onClick={() => markRead(notif.id)}
              className="p-2.5 rounded-xl transition-colors flex items-center gap-2"
              style={{
                background: notif.read ? "transparent" : "var(--primary-subtle)",
                border: `1px solid ${notif.read ? "var(--border)" : "var(--primary)"}`,
              }}
            >
              <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold flex-shrink-0 overflow-hidden relative"
                style={{ background: "var(--primary-subtle)", color: "var(--primary)" }}>
                {notif.groupImg
                  ? <img src={notif.groupImg} alt="" className="w-full h-full object-cover" />
                  : notif.groupName.slice(0, 2).toUpperCase()}
                {!notif.read && (
                  <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                    style={{ background: "var(--primary)", border: "1.5px solid var(--bg)" }} />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs leading-snug" style={{ color: "var(--fg)" }}>
                  <span className="font-semibold">{notif.groupName}</span> has new posts
                </p>
                <p className="text-[10px]" style={{ color: "var(--fg-subtle)" }}>Tap to view</p>
              </div>
            </Link>
          ))}

        </div>
      )}
    </section>
  );
}
