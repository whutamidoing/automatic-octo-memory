"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import PageShell from "@/app/components/PageShell";
import Avatar from "@/app/components/Avatar";
import { getUserFriendRequests, acceptFriendRequest, deleteFriend } from "@/app/lib/friend";
import Friend from "@/app/types/friend";

// Notifications are derived from friend requests and post activity
// We compose them here until a dedicated /api/notification endpoint exists

type Notification = {
  id: string;
  type: "friend_request" | "friend_accepted" | "post_like" | "comment";
  userName: string;
  profileImg?: string;
  message: string;
  time: Date;
  read: boolean;
  meta?: Friend; // for friend requests
};

export default function NotificationsPage() {
  const { getToken, userId } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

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
      await acceptFriendRequest({ receiverId: userId, status: "ACCEPTED" }, notif.meta.id, token);
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === notif.id
            ? { ...n, type: "friend_accepted", message: "is now your friend.", read: true }
            : n
        )
      );
    } catch (e) { console.error(e); }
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
    <PageShell
      title="Notifications"
      description={unread > 0 ? `${unread} unread` : "All caught up"}
      actions={
        unread > 0 ? (
          <button
            onClick={markAllRead}
            className="text-xs text-primary hover:underline"
          >
            Mark all read
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <div className="flex flex-col gap-3">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted/10 animate-pulse" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-3xl mb-3">🔔</p>
          <p className="text-sm text-muted">No notifications yet.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {notifications.map((notif) => (
            <div
              key={notif.id}
              onClick={() => setNotifications((prev) => prev.map((n) => n.id === notif.id ? { ...n, read: true } : n))}
              className={`flex items-start gap-3 p-4 rounded-xl border transition-colors cursor-pointer ${
                notif.read
                  ? "border-muted/10 bg-background"
                  : "border-primary/20 bg-primary/5"
              }`}
            >
              <div className="relative flex-shrink-0">
                <Avatar userName={notif.userName} profileImg={notif.profileImg} size="md" />
                {!notif.read && (
                  <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary border-2 border-background" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm text-foreground">
                  <span className="font-medium">{notif.userName}</span>{" "}
                  {notif.message}
                </p>
                <p className="text-xs text-muted mt-0.5">
                  {timeAgo(notif.time)}
                </p>

                {notif.type === "friend_request" && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={(e) => { e.stopPropagation(); handleAccept(notif); }}
                      className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity"
                    >
                      Accept
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDecline(notif); }}
                      className="text-xs px-3 py-1.5 rounded-lg border border-muted/20 text-muted hover:bg-muted/10 transition-colors"
                    >
                      Decline
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageShell>
  );
}

function timeAgo(date: Date) {
  const s = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}
