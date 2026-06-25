"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import PageShell from "@/app/components/PageShell";
import PostCard from "@/app/components/PostCard";
import Avatar from "@/app/components/Avatar";
import { getGroup, followGroup } from "@/app/lib/group";
import { getGroupPosts } from "@/app/lib/group";
import Group from "@/app/types/group";
import Post from "@/app/types/post";

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { getToken } = useAuth();
  const [group, setGroup] = useState<Group | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const token = await getToken();
        const [g, p] = await Promise.allSettled([
          getGroup(id, token),
          getGroupPosts(id, token),
        ]);
        if (g.status === "fulfilled") setGroup(g.value);
        if (p.status === "fulfilled") setPosts(Array.isArray(p.value) ? p.value : []);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [id]);

  async function handleJoinLeave() {
    if (!group) return;
    setJoining(true);
    try {
      const token = await getToken();
      await followGroup({ role: group.isFollowed ? "LEAVE" : "MEMBER" }, token, group.id);
      setGroup((g) => g ? { ...g, isFollowed: !g.isFollowed } : g);
    } catch (e) { console.error(e); }
    finally { setJoining(false); }
  }

  if (loading) {
    return (
      <PageShell title="Group">
        <div className="flex flex-col gap-4">
          <div className="h-48 rounded-2xl bg-muted/10 animate-pulse" />
          <div className="h-40 rounded-2xl bg-muted/10 animate-pulse" />
        </div>
      </PageShell>
    );
  }

  if (!group) {
    return <PageShell title="Group"><p className="text-muted text-sm">Group not found.</p></PageShell>;
  }

  return (
    <PageShell title={group.groupName}>
      {/* Group header */}
      <div className="bg-background border border-muted/20 rounded-2xl overflow-hidden mb-6">
        <div className="h-32 bg-gradient-to-r from-primary/30 to-primary/10">
          {group.bannerImg && <img src={group.bannerImg} alt="" className="w-full h-full object-cover" />}
        </div>
        <div className="px-5 pb-5">
          <div className="-mt-8 flex items-end justify-between mb-3">
            <div className="w-16 h-16 rounded-xl border-4 border-background bg-primary/10 text-primary flex items-center justify-center font-semibold text-lg overflow-hidden">
              {group.groupImg
                ? <img src={group.groupImg} alt="" className="w-full h-full object-cover" />
                : group.groupName.slice(0, 2).toUpperCase()}
            </div>
            {!group.isAdmin && (
              <button
                onClick={handleJoinLeave}
                disabled={joining}
                className={`text-sm px-4 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50 ${
                  group.isFollowed
                    ? "border border-muted/20 text-muted hover:bg-muted/10"
                    : "bg-primary text-white hover:opacity-90"
                }`}
              >
                {joining ? "…" : group.isFollowed ? "Leave group" : "Join group"}
              </button>
            )}
          </div>
          <h2 className="text-lg font-semibold text-foreground">{group.groupName}</h2>
          {group.description && <p className="text-sm text-muted mt-1">{group.description}</p>}

          <div className="flex gap-4 mt-3 text-sm text-muted">
            <span>{(group.populationCount ?? 0).toLocaleString()} members</span>
            {group.isAdmin && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">Admin</span>
            )}
          </div>

          {group.groupThemes?.length > 0 && (
            <div className="flex gap-1.5 flex-wrap mt-3">
              {group.groupThemes.map((t) => (
                <span key={t} className="text-xs px-2.5 py-0.5 rounded-full bg-primary/10 text-primary">{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Posts */}
      <h3 className="text-sm font-medium text-muted uppercase tracking-wider mb-3">Posts</h3>
      {posts.length === 0 ? (
        <p className="text-sm text-muted text-center py-10">No posts in this group yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </PageShell>
  );
}
