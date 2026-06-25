"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import PageShell from "@/app/components/PageShell";
import PostCard from "@/app/components/PostCard";
import Avatar from "@/app/components/Avatar";
import { getPosts } from "@/app/lib/post";
import { getUsers, getUser } from "@/app/lib/user";
import { sendFriendRequest, getUsersFriends } from "@/app/lib/friend";
import Post from "@/app/types/post";
import User from "@/app/types/user";
import Friend from "@/app/types/friend";

type Tab = "posts" | "people";

export default function DiscoverPage() {
  const { getToken, userId } = useAuth();
  const [tab, setTab] = useState<Tab>("posts");
  const [posts, setPosts] = useState<Post[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [friendIds, setFriendIds] = useState<Set<string>>(new Set());
  const [pendingSent, setPendingSent] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const token = await getToken();
        const [p, u, f] = await Promise.allSettled([
          getPosts(token),
          getUsers(),
          (async () => {
            try {
              const data = await getUsersFriends(token);
              return Array.isArray(data) ? data : [];
            } catch { return []; }
          })(),
        ]);

        if (p.status === "fulfilled") setPosts(Array.isArray(p.value) ? p.value : []);
        if (u.status === "fulfilled") {
          const all = Array.isArray(u.value) ? u.value : [];
          setUsers(all.filter((u: User) => u.id !== userId));
        }
        if (f.status === "fulfilled") {
          const ids = new Set<string>(f.value.map((fr: Friend) => fr.otherUser?.id).filter(Boolean));
          setFriendIds(ids);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [userId]);

  async function handleAdd(user: User) {
    try {
      const token = await getToken();
      await sendFriendRequest({ receiverId: user.id, status: "PENDING" }, token);
      setPendingSent((prev) => new Set([...prev, user.id]));
    } catch (e) { console.error(e); }
  }

  const filteredPosts = posts.filter((p) =>
    !search ||
    p.title.toLowerCase().includes(search.toLowerCase()) ||
    p.tags.some((t) => t.toLowerCase().includes(search.toLowerCase())) ||
    p.author.userName.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUsers = users.filter((u) =>
    !search || u.userName.toLowerCase().includes(search.toLowerCase())
  );

  // Collect all unique tags from posts for quick filtering
  const allTags = [...new Set(posts.flatMap((p) => p.tags))].slice(0, 12);

  return (
    <PageShell title="Discover">
      <div className="flex gap-1 mb-4 border-b border-muted/20">
        {(["posts", "people"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors capitalize ${
              tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={tab === "posts" ? "Search posts, tags, people…" : "Search people…"}
        className="w-full px-4 py-2.5 text-sm rounded-xl border border-muted/20 bg-background text-foreground focus:outline-none focus:border-primary mb-4"
      />

      {tab === "posts" && !search && allTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-4">
          {allTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSearch(tag)}
              className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-muted/10 animate-pulse" />)}
        </div>
      ) : tab === "posts" ? (
        filteredPosts.length === 0 ? (
          <p className="text-sm text-muted text-center py-12">No posts found{search ? ` for "${search}"` : ""}.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {filteredPosts.map((post) => <PostCard key={post.id} post={post} />)}
          </div>
        )
      ) : (
        filteredUsers.length === 0 ? (
          <p className="text-sm text-muted text-center py-12">No people found{search ? ` for "${search}"` : ""}.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredUsers.map((user) => (
              <div key={user.id} className="flex items-center gap-3 p-3 rounded-xl border border-muted/20 bg-background">
                <Avatar userName={user.userName} size="md" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground">{user.userName}</p>
                  {(user.fname || user.lName) && (
                    <p className="text-xs text-muted">{`${user.fname ?? ""} ${user.lName ?? ""}`.trim()}</p>
                  )}
                </div>
                {friendIds.has(user.id) ? (
                  <span className="text-xs text-muted px-3 py-1.5">Friends</span>
                ) : pendingSent.has(user.id) ? (
                  <span className="text-xs text-muted px-3 py-1.5">Sent</span>
                ) : (
                  <button
                    onClick={() => handleAdd(user)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity"
                  >
                    Add friend
                  </button>
                )}
              </div>
            ))}
          </div>
        )
      )}
    </PageShell>
  );
}
