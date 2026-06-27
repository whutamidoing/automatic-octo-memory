"use client";
import { useEffect, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { useAuth, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import PageShell from "@/app/components/PageShell";
import PostCard from "@/app/components/PostCard";
import Avatar from "@/app/components/Avatar";
import {
  getGroup,
  followGroup,
  getGroupPosts,
  deleteGroup,
  getGroupMembers,
  kickMember,
  inviteMember,
} from "@/app/lib/group";
import { getUsersFriends } from "@/app/lib/friend";
import { postPost } from "@/app/lib/post";
import Group from "@/app/types/group";
import Post from "@/app/types/post";
import Friend from "@/app/types/friend";

// ── Icons ─────────────────────────────────────────────────────────────────────
function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6M14 11v6" />
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
    </svg>
  );
}
function UsersIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}
function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}
function PenIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}
function XIcon({ size = 4 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={`w-${size} h-${size}`}>
      <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

type Member = { id: string; userName: string; profileImg: string };

// ── Modal wrapper ─────────────────────────────────────────────────────────────
function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center" style={{ background: "rgba(0,0,0,0.6)" }}>
      <div
        className="w-full max-w-md rounded-t-3xl sm:rounded-2xl flex flex-col max-h-[85vh]"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center justify-between px-5 pt-5 pb-4" style={{ borderBottom: "1px solid var(--border)" }}>
          <h3 className="text-sm font-semibold" style={{ color: "var(--fg)" }}>{title}</h3>
          <button onClick={onClose} className="p-1.5 rounded-lg" style={{ color: "var(--fg-muted)" }}>
            <XIcon />
          </button>
        </div>
        <div className="overflow-y-auto flex-1 px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

export default function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { getToken, userId } = useAuth();
  const { user: clerkUser } = useUser();
  const router = useRouter();

  const [group, setGroup] = useState<Group | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);

  // modal states
  const [showMembers, setShowMembers] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showPost, setShowPost] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  // post composer
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [postImages, setPostImages] = useState<string[]>([]);
  const [postTags, setPostTags] = useState<string[]>([]);
  const [postTagInput, setPostTagInput] = useState("");
  const [postSubmitting, setPostSubmitting] = useState(false);

  // invite search
  const [inviteSearch, setInviteSearch] = useState("");
  const [inviting, setInviting] = useState<string | null>(null);

  // kick state
  const [kicking, setKicking] = useState<string | null>(null);

  // delete state
  const [deleting, setDeleting] = useState(false);

  function normaliseMembers(data: any): Member[] {
    const list = Array.isArray(data)
      ? data
      : Array.isArray(data?.groupMembers)
      ? data.groupMembers
      : Array.isArray(data?.members)
      ? data.members
      : Array.isArray(data?.data)
      ? data.data
      : [];
    return list.map((m: any) => ({
      id: m.id ?? m.userId ?? m.user?.id,
      userName: m.userName ?? m.user?.userName ?? m.username ?? "unknown",
      profileImg: m.profileImg ?? m.user?.profileImg ?? m.avatar ?? "",
    }));
  }

  useEffect(() => {
    if (!id) return;
    (async () => {
      try {
        const token = await getToken();
        const [g, p, m] = await Promise.allSettled([
          getGroup(id, token),
          getGroupPosts(id, token),
          getGroupMembers(id, token),
        ]);
        if (g.status === "fulfilled") setGroup(g.value);
        if (p.status === "fulfilled") setPosts(Array.isArray(p.value) ? p.value : []);
        if (m.status === "fulfilled") {
          console.log("[members] raw API response:", JSON.stringify(m.value, null, 2));
          setMembers(normaliseMembers(m.value));
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [id]);

  // Re-fetch members when modal opens only if we have none yet
  useEffect(() => {
    if (!showMembers || !id || members.length > 0) return;
    (async () => {
      try {
        const token = await getToken();
        const data = await getGroupMembers(id, token);
        setMembers(normaliseMembers(data));
      } catch (e) { console.error(e); }
    })();
  }, [showMembers]);

  // Lazy-load friends when invite modal opens
  useEffect(() => {
    if (!showInvite) return;
    (async () => {
      try {
        const token = await getToken();
        const data = await getUsersFriends(token);
        setFriends(Array.isArray(data) ? data : []);
      } catch (e) { console.error(e); }
    })();
  }, [showInvite]);

  async function handleJoinLeave() {
    if (!group) return;
    const isLeaving = group.isFollowed;
    setJoining(true);
    try {
      const token = await getToken();
      await followGroup({ role: isLeaving ? "LEAVE" : "MEMBER" }, token, group.id);
      // Optimistically update all related state immediately
      setGroup((g) => g ? {
        ...g,
        isFollowed: !isLeaving,
        populationCount: Math.max(0, (g.populationCount ?? 1) + (isLeaving ? -1 : 1)),
      } : g);
      if (isLeaving && userId) {
        // Remove self from the members list if it's already loaded
        setMembers((prev) => prev.filter((m) => m.id !== userId));
      }
    } catch (e) { console.error(e); }
    finally { setJoining(false); }
  }

  async function handleDelete() {
    if (!group) return;
    setDeleting(true);
    try {
      const token = await getToken();
      await deleteGroup(group.id, token);
      router.push("/groups");
    } catch (e) { console.error(e); setDeleting(false); }
  }

  async function handleKick(memberId: string) {
    if (!group) return;
    setKicking(memberId);
    try {
      const token = await getToken();
      await kickMember(group.id, memberId, token);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      setGroup((g) => g ? { ...g, populationCount: Math.max(0, (g.populationCount ?? 1) - 1) } : g);
    } catch (e) { console.error(e); }
    finally { setKicking(null); }
  }

  async function handleInvite(friendUserId: string) {
    if (!group) return;
    setInviting(friendUserId);
    try {
      const token = await getToken();
      await inviteMember(group.id, friendUserId, token);
    } catch (e) { console.error(e); }
    finally { setInviting(null); }
  }

  async function handlePost() {
    if (!postContent.trim() || !group || !userId) return;
    setPostSubmitting(true);
    try {
      const token = await getToken();
      const created = await postPost(
        {
          title: postTitle.trim() || postContent.slice(0, 60),
          content: postContent.trim(),
          tags: postTags,
          images: postImages,
          status: "published",
          authorId: userId,
          groupId: group.id,
        },
        token,
      );
      // Ensure the returned post has an author field so PostCard doesn't crash
      const authoredPost: Post = {
        ...created,
        author: created?.author ?? {
          userName: clerkUser?.username ?? clerkUser?.firstName ?? "You",
          profileImg: clerkUser?.imageUrl ?? "",
        },
      };
      setPosts((prev) => [authoredPost, ...prev]);
      setPostTitle("");
      setPostContent("");
      setPostImages([]);
      setPostTags([]);
      setPostTagInput("");
      setShowPost(false);
    } catch (e) { console.error(e); }
    finally { setPostSubmitting(false); }
  }

  // Helper: resolve image src safely (avoid broken img tags)
  function safeImg(src: string | null | undefined) {
    if (!src || src.trim() === "") return null;
    return src;
  }

  const filteredFriends = friends.filter((f) =>
    f.otherUser?.userName?.toLowerCase().includes(inviteSearch.toLowerCase())
  );

  const memberIds = new Set(members.map((m) => m.id));

  if (loading) {
    return (
      <PageShell title="Group">
        <div className="flex flex-col gap-4">
          <div className="h-48 rounded-2xl animate-pulse" style={{ background: "var(--bg-subtle)" }} />
          <div className="h-40 rounded-2xl animate-pulse" style={{ background: "var(--bg-subtle)" }} />
        </div>
      </PageShell>
    );
  }

  if (!group) {
    return <PageShell title="Group"><p className="text-sm" style={{ color: "var(--fg-muted)" }}>Group not found.</p></PageShell>;
  }

  const groupImgSrc = safeImg(group.groupImg);
  const bannerImgSrc = safeImg(group.bannerImg);
  const canPost = group.isAdmin || group.isFollowed;

  return (
    <PageShell title={group.groupName}>
      {/* ── Group header card ─────────────────────────────────────────────── */}
      <div
        className="rounded-2xl overflow-hidden mb-6"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      >
        {/* Banner */}
        <div
          className="h-32 relative"
          style={{
            background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 30%, transparent), color-mix(in srgb, var(--primary) 8%, transparent))",
          }}
        >
          {bannerImgSrc && (
            <img
              src={bannerImgSrc}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => { e.currentTarget.style.display = "none"; }}
            />
          )}
        </div>

        <div className="px-5 pb-5">
          {/* Avatar + action row */}
          <div className="-mt-8 flex items-end justify-between mb-3">
            <div
              className="w-16 h-16 rounded-xl border-4 flex items-center justify-center font-semibold text-lg overflow-hidden flex-shrink-0 relative"
              style={{
                background: "color-mix(in srgb, var(--primary) 20%, var(--bg))",
                color: "var(--primary)",
                borderColor: "var(--bg)",
              }}
            >
              <span className="absolute inset-0 flex items-center justify-center text-lg font-bold select-none" style={{ color: "var(--primary)" }}>
                {group.groupName.slice(0, 2).toUpperCase()}
              </span>
              {groupImgSrc && (
                <img
                  src={groupImgSrc}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                  onError={(e) => { e.currentTarget.style.display = "none"; }}
                />
              )}
            </div>

            {/* Admin actions */}
            <div className="flex gap-2 flex-wrap justify-end">
              {group.isAdmin && (
                <>
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80"
                    style={{ background: "color-mix(in srgb, #ef4444 12%, transparent)", color: "#ef4444", border: "1px solid color-mix(in srgb, #ef4444 30%, transparent)" }}
                  >
                    <TrashIcon /> Delete
                  </button>
                  <button
                    onClick={() => setShowMembers(true)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80"
                    style={{ background: "var(--bg-subtle)", color: "var(--fg)", border: "1px solid var(--border)" }}
                  >
                    <UsersIcon /> Members
                  </button>
                  <button
                    onClick={() => setShowInvite(true)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity hover:opacity-80"
                    style={{ background: "var(--bg-subtle)", color: "var(--fg)", border: "1px solid var(--border)" }}
                  >
                    <PlusIcon /> Invite
                  </button>
                </>
              )}
              {!group.isAdmin && (
                <button
                  onClick={handleJoinLeave}
                  disabled={joining}
                  className="text-sm px-4 py-2 rounded-lg font-medium transition-opacity disabled:opacity-50"
                  style={
                    group.isFollowed
                      ? { border: "1px solid var(--border)", color: "var(--fg-muted)", background: "var(--bg)" }
                      : { background: "var(--primary)", color: "var(--primary-fg)" }
                  }
                >
                  {joining ? "…" : group.isFollowed ? "Leave group" : "Join group"}
                </button>
              )}
            </div>
          </div>

          <h2 className="text-lg font-semibold" style={{ color: "var(--fg)" }}>{group.groupName}</h2>
          {group.description && (
            <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>{group.description}</p>
          )}

          <div className="flex flex-wrap gap-3 mt-3 text-sm" style={{ color: "var(--fg-muted)" }}>
            <button
              onClick={() => setShowMembers(true)}
              className="hover:underline"
              style={{ color: "var(--fg-muted)" }}
            >
              {(group.populationCount ?? 0).toLocaleString()} members
            </button>
            {group.isAdmin && (
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium"
                style={{ background: "color-mix(in srgb, var(--primary) 15%, transparent)", color: "var(--primary)" }}
              >
                Admin
              </span>
            )}
          </div>

          {group.groupThemes?.length > 0 && (
            <div className="flex gap-1.5 flex-wrap mt-3">
              {group.groupThemes.map((t) => (
                <span
                  key={t}
                  className="text-xs px-2.5 py-0.5 rounded-full"
                  style={{ background: "color-mix(in srgb, var(--primary) 10%, transparent)", color: "var(--primary)" }}
                >
                  {t}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ── Post composer ────────────────────────────────────────────────────── */}
      {canPost && (
        <button
          onClick={() => setShowPost(true)}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-2xl mb-6 text-left transition-all"
          style={{
            background: "var(--bg)",
            border: "1px solid var(--border)",
            color: "var(--fg-muted)",
          }}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold"
            style={{ background: "color-mix(in srgb, var(--primary) 20%, var(--bg))", color: "var(--primary)" }}
          >
            <PenIcon />
          </div>
          <span className="text-sm">Write something in {group.groupName}…</span>
        </button>
      )}

      {/* ── Posts ────────────────────────────────────────────────────────────── */}
      <h3
        className="text-xs font-medium uppercase tracking-wider mb-3"
        style={{ color: "var(--fg-muted)" }}
      >
        Posts
      </h3>
      {posts.length === 0 ? (
        <p className="text-sm text-center py-10" style={{ color: "var(--fg-muted)" }}>
          No posts in this group yet.{canPost ? " Be the first!" : ""}
        </p>
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}

      {/* ── Delete confirm modal ─────────────────────────────────────────────── */}
      {showDeleteConfirm && (
        <Modal title="Delete Group" onClose={() => setShowDeleteConfirm(false)}>
          <p className="text-sm mb-5" style={{ color: "var(--fg-muted)" }}>
            Are you sure you want to delete <strong style={{ color: "var(--fg)" }}>{group.groupName}</strong>? This action cannot be undone and will remove all posts and members.
          </p>
          <div className="flex gap-3">
            <button
              onClick={handleDelete}
              disabled={deleting}
              className="flex-1 py-2.5 text-sm font-medium rounded-xl transition-opacity disabled:opacity-50"
              style={{ background: "#ef4444", color: "#fff" }}
            >
              {deleting ? "Deleting…" : "Delete group"}
            </button>
            <button
              onClick={() => setShowDeleteConfirm(false)}
              className="flex-1 py-2.5 text-sm rounded-xl"
              style={{ border: "1px solid var(--border)", color: "var(--fg-muted)" }}
            >
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {/* ── Members modal ────────────────────────────────────────────────────── */}
      {showMembers && (
        <Modal title={`Members (${members.length})`} onClose={() => setShowMembers(false)}>
          {members.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: "var(--fg-muted)" }}>No members found.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {members.map((m) => {
                const memberImgSrc = safeImg(m.profileImg);
                const isCurrentUser = m.id === userId;
                return (
                  <div
                    key={m.id}
                    className="flex items-center gap-3 py-2"
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <div
                      className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-sm font-bold relative"
                      style={{ background: "color-mix(in srgb, var(--primary) 20%, var(--bg))", color: "var(--primary)" }}
                    >
                      <span>{(m.userName ?? "?").slice(0, 2).toUpperCase()}</span>
                      {memberImgSrc && (
                        <img
                          src={memberImgSrc}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      )}
                    </div>
                    <span className="flex-1 text-sm font-medium" style={{ color: "var(--fg)" }}>
                      @{m.userName}
                      {isCurrentUser && (
                        <span className="ml-2 text-xs" style={{ color: "var(--fg-subtle)" }}>(you)</span>
                      )}
                    </span>
                    {group.isAdmin && !isCurrentUser && (
                      <button
                        onClick={() => handleKick(m.id)}
                        disabled={kicking === m.id}
                        className="text-xs px-2.5 py-1 rounded-lg transition-opacity disabled:opacity-40"
                        style={{ background: "color-mix(in srgb, #ef4444 12%, transparent)", color: "#ef4444", border: "1px solid color-mix(in srgb, #ef4444 25%, transparent)" }}
                      >
                        {kicking === m.id ? "…" : "Kick"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {/* ── Invite modal ─────────────────────────────────────────────────────── */}
      {showInvite && (
        <Modal title="Invite Friends" onClose={() => setShowInvite(false)}>
          <input
            value={inviteSearch}
            onChange={(e) => setInviteSearch(e.target.value)}
            placeholder="Search friends…"
            className="w-full px-3 py-2 text-sm rounded-xl mb-4 focus:outline-none"
            style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
          />
          {filteredFriends.length === 0 ? (
            <p className="text-sm text-center py-6" style={{ color: "var(--fg-muted)" }}>
              {friends.length === 0 ? "No friends yet." : "No friends match your search."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {filteredFriends.map((f) => {
                const friendImgSrc = safeImg(f.otherUser?.profileImg);
                const alreadyMember = memberIds.has(f.otherUser?.id);
                return (
                  <div
                    key={f.id}
                    className="flex items-center gap-3 py-2"
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <div
                      className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center text-sm font-bold relative"
                      style={{ background: "color-mix(in srgb, var(--primary) 20%, var(--bg))", color: "var(--primary)" }}
                    >
                      <span>{(f.otherUser?.userName ?? "?").slice(0, 2).toUpperCase()}</span>
                      {friendImgSrc && (
                        <img
                          src={friendImgSrc}
                          alt=""
                          className="absolute inset-0 w-full h-full object-cover"
                          onError={(e) => { e.currentTarget.style.display = "none"; }}
                        />
                      )}
                    </div>
                    <span className="flex-1 text-sm font-medium" style={{ color: "var(--fg)" }}>
                      @{f.otherUser?.userName}
                    </span>
                    {alreadyMember ? (
                      <span className="text-xs px-2.5 py-1 rounded-lg" style={{ color: "var(--fg-muted)" }}>
                        Already in
                      </span>
                    ) : (
                      <button
                        onClick={() => handleInvite(f.otherUser?.id)}
                        disabled={inviting === f.otherUser?.id}
                        className="text-xs px-2.5 py-1 rounded-lg font-medium transition-opacity disabled:opacity-50"
                        style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
                      >
                        {inviting === f.otherUser?.id ? "…" : "Invite"}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </Modal>
      )}

      {/* ── Post composer modal ───────────────────────────────────────────────── */}
      {showPost && (
        <Modal title={`Post in ${group.groupName}`} onClose={() => setShowPost(false)}>
          <div className="flex flex-col gap-3">
            <input
              value={postTitle}
              onChange={(e) => setPostTitle(e.target.value)}
              placeholder="Title (optional)"
              className="w-full px-3 py-2.5 text-sm rounded-xl focus:outline-none"
              style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
            />
            <textarea
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              placeholder="What's on your mind?"
              rows={5}
              className="w-full px-3 py-2.5 text-sm rounded-xl resize-none focus:outline-none"
              style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
            />

            {/* ── Image URLs ── */}
            <div>
              <p className="text-xs font-medium mb-1.5" style={{ color: "var(--fg-muted)" }}>Images / GIFs (paste URLs)</p>
              <div className="flex gap-2">
                <input
                  id="post-img-input"
                  placeholder="https://..."
                  className="flex-1 px-3 py-2 text-sm rounded-xl focus:outline-none"
                  style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const val = (e.target as HTMLInputElement).value.trim();
                      if (val && !postImages.includes(val)) setPostImages((p) => [...p, val]);
                      (e.target as HTMLInputElement).value = "";
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const inp = document.getElementById("post-img-input") as HTMLInputElement;
                    const val = inp?.value.trim();
                    if (val && !postImages.includes(val)) { setPostImages((p) => [...p, val]); inp.value = ""; }
                  }}
                  className="px-3 py-2 text-xs rounded-xl font-medium"
                  style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
                >Add</button>
              </div>
              {postImages.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {postImages.map((url, i) => (
                    <div key={i} className="relative group w-16 h-16 rounded-lg overflow-hidden flex-shrink-0" style={{ border: "1px solid var(--border)" }}>
                      <img src={url} alt="" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.opacity = "0.3"; }} />
                      <button
                        onClick={() => setPostImages((p) => p.filter((_, j) => j !== i))}
                        className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold"
                        style={{ background: "rgba(0,0,0,0.6)", color: "#fff" }}
                      >✕</button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ── Tags ── */}
            <div>
              <p className="text-xs font-medium mb-1.5" style={{ color: "var(--fg-muted)" }}>Tags</p>
              <div className="flex gap-2">
                <input
                  value={postTagInput}
                  onChange={(e) => setPostTagInput(e.target.value)}
                  placeholder="Add a tag…"
                  className="flex-1 px-3 py-2 text-sm rounded-xl focus:outline-none"
                  style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      const val = postTagInput.trim().replace(/^#/, "");
                      if (val && !postTags.includes(val)) setPostTags((p) => [...p, val]);
                      setPostTagInput("");
                    }
                  }}
                />
                <button
                  onClick={() => {
                    const val = postTagInput.trim().replace(/^#/, "");
                    if (val && !postTags.includes(val)) { setPostTags((p) => [...p, val]); setPostTagInput(""); }
                  }}
                  className="px-3 py-2 text-xs rounded-xl font-medium"
                  style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg)" }}
                >Add</button>
              </div>
              {postTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {postTags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full"
                      style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)", color: "var(--primary)" }}
                    >
                      #{tag}
                      <button onClick={() => setPostTags((p) => p.filter((t) => t !== tag))} className="opacity-60 hover:opacity-100">✕</button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <button
              onClick={handlePost}
              disabled={postSubmitting || !postContent.trim()}
              className="w-full py-2.5 text-sm font-medium rounded-xl transition-opacity disabled:opacity-40"
              style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
            >
              {postSubmitting ? "Posting…" : "Post"}
            </button>
          </div>
        </Modal>
      )}
    </PageShell>
  );
}
