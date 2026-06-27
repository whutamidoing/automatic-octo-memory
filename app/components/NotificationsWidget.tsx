"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import Avatar from "@/app/components/Avatar";
import {
  getUserFriendRequests,
  acceptFriendRequest,
  deleteFriend,
} from "@/app/lib/friend";
import Friend from "@/app/types/friend";

type Notification = {
  id: string;
  type: "friend_request" | "friend_accepted";
  userName: string;
  profileImg?: string;
  message: string;
  time: Date;
  read: boolean;
  meta?: Friend;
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
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [, setTick] = useState(0);

  // Re-render every 30s so timestamps stay fresh
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const token = await getToken();
        let requests: Friend[] = [];
        try {
          const data = await getUserFriendRequests(token);
          requests = Array.isArray(data) ? data : [];
        } catch {}

        const notifs: Notification[] = requests.map((req) => ({
          id: `friend_req_${req.id}`,
          type: "friend_request",
          userName: req.otherUser?.userName ?? "Someone",
          profileImg: req.otherUser?.profileImg,
          message: "sent you a friend request.",
          time: new Date(req.createdAt),
          read: false,
          meta: req,
        }));

        setNotifications(notifs);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  async function handleAccept(notif: Notification) {
    if (!userId || !notif.meta) return;
    try {
      const token = await getToken();
      await acceptFriendRequest(
        { receiverId: userId, status: "ACCEPTED" },
        notif.meta.id,
        token
      );
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id
            ? { ...n, type: "friend_accepted", message: "is now your friend.", read: true }
            : n
        )
      );
    } catch (e) {
      console.error(e);
    }
  }

  async function handleDecline(notif: Notification) {
    if (!notif.meta) return;
    try {
      const token = await getToken();
      await deleteFriend(notif.meta.id, token);
    } catch {}
    setNotifications((prev) => prev.filter((n) => n.id !== notif.id));
  }

  function markAllRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <section>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <p
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--fg-muted)" }}
          >
            Notifications
          </p>
          {unread > 0 && (
            <span
              className="text-[10px] px-1.5 py-0.5 rounded-full font-bold"
              style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
            >
              {unread}
            </span>
          )}
        </div>
        {unread > 0 && (
          <button
            onClick={markAllRead}
            className="text-[10px] hover:underline"
            style={{ color: "var(--primary)" }}
          >
            Mark all read
          </button>
        )}
      </div>

      {/* Body */}
      {loading ? (
        <div className="flex flex-col gap-2">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-14 rounded-xl animate-pulse"
              style={{ background: "var(--bg-subtle)" }}
            />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-4">
          <p className="text-lg mb-1">🔔</p>
          <p className="text-xs" style={{ color: "var(--fg-subtle)" }}>
            No notifications yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() =>
                setNotifications((prev) =>
                  prev.map((n) =>
                    n.id === notif.id ? { ...n, read: true } : n
                  )
                )
              }
              className="p-2.5 rounded-xl cursor-pointer transition-colors"
              style={{
                background: notif.read ? "transparent" : "var(--primary-subtle)",
                border: `1px solid ${notif.read ? "var(--border)" : "var(--primary)"}`,
              }}
            >
              <div className="flex items-start gap-2">
                <div className="relative flex-shrink-0">
                  <Avatar
                    userName={notif.userName}
                    profileImg={notif.profileImg}
                    size="sm"
                  />
                  {!notif.read && (
                    <span
                      className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full"
                      style={{
                        background: "var(--primary)",
                        border: "1.5px solid var(--bg)",
                      }}
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs leading-snug" style={{ color: "var(--fg)" }}>
                    <span className="font-semibold">@{notif.userName}</span>{" "}
                    {notif.message}
                  </p>
                  <p className="text-[10px] mt-0.5" style={{ color: "var(--fg-subtle)" }}>
                    {timeAgo(notif.time)}
                  </p>

                  {notif.type === "friend_request" && (
                    <div className="flex gap-1.5 mt-1.5">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAccept(notif);
                        }}
                        className="text-[10px] px-2.5 py-1 rounded-md font-medium transition-opacity hover:opacity-90"
                        style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
                      >
                        Accept
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDecline(notif);
                        }}
                        className="text-[10px] px-2.5 py-1 rounded-md font-medium transition-opacity hover:opacity-80"
                        style={{
                          background: "var(--bg-subtle)",
                          border: "1px solid var(--border)",
                          color: "var(--fg-muted)",
                        }}
                      >
                        Decline
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
