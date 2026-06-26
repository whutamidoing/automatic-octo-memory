"use client";
import { useState, useEffect, useRef } from "react";
import Post from "@/app/types/post";
import Comment from "@/app/types/comment";
import Avatar from "./Avatar";
import { likePost } from "@/app/lib/post";
import { getPostComments, postComment } from "@/app/lib/comment";
import { useAuth } from "@clerk/nextjs";
import { getUser } from "../lib/user";
import User from "../types/user";

function timeAgo(date: Date) {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return "just now";
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

function getSavedIds(userId: string): Set<number> {
  try {
    const raw = localStorage.getItem(`saved_posts_${userId}`);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}
function setSavedIds(userId: string, ids: Set<number>) {
  try {
    localStorage.setItem(`saved_posts_${userId}`, JSON.stringify([...ids]));
  } catch {}
}

// ── Share modal ───────────────────────────────────────────────────────────────
function ShareModal({ post, onClose }: { post: Post; onClose: () => void }) {
  const url =
    typeof window !== "undefined"
      ? `${window.location.origin}/post/${post.id}`
      : "";
  const [copied, setCopied] = useState(false);

  function copyLink() {
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  const shareOptions = [
    {
      label: "Copy link",
      icon: (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.8}
          className="w-4 h-4"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
          />
        </svg>
      ),
      action: copyLink,
      highlight: copied,
      label2: copied ? "Copied!" : "Copy link",
    },
    {
      label: "Share to Facebook",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="#1877F2">
          <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.793-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971h-1.513c-1.491 0-1.956.93-1.956 1.887v2.266h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z" />
        </svg>
      ),
      action: () =>
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`,
          "_blank",
        ),
      highlight: false,
      label2: "Share to Facebook",
    },
    {
      label: "Share to X",
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      ),
      action: () =>
        window.open(
          `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(post.title)}`,
          "_blank",
        ),
      highlight: false,
      label2: "Share to X",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0,0,0,0.5)" }}
      />
      <div
        className="relative w-full max-w-sm rounded-2xl p-5 flex flex-col gap-3"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-semibold text-sm" style={{ color: "var(--fg)" }}>
            Share post
          </h3>
          <button onClick={onClose} style={{ color: "var(--fg-muted)" }}>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18 18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* URL bar */}
        <div
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs truncate"
          style={{
            background: "var(--bg-subtle)",
            border: "1px solid var(--border)",
            color: "var(--fg-muted)",
          }}
        >
          <span className="flex-1 truncate">{url}</span>
        </div>

        {shareOptions.map((opt) => (
          <button
            key={opt.label}
            onClick={opt.action}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors w-full text-left"
            style={{
              background: opt.highlight
                ? "color-mix(in srgb, var(--primary) 12%, transparent)"
                : "var(--bg-subtle)",
              color: opt.highlight ? "var(--primary)" : "var(--fg)",
              border: "1px solid var(--border)",
            }}
          >
            {opt.icon}
            {opt.label2}
          </button>
        ))}
      </div>
    </div>
  );
}

// ── Comment section ───────────────────────────────────────────────────────────
function CommentSection({ post }: { post: Post }) {
  const { getToken, userId } = useAuth();
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [user, setUser] = useState<User>();

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const token = await getToken();
        const data = await getPostComments(String(post.id), token);
        const user = await getUser(userId);
        setUser(user);
        setComments(Array.isArray(data) ? data : []);
      } catch (e: any) {
        if (!e?.message?.includes("not found")) console.error(e);
        setComments([]);
      } finally {
        setLoading(false);
      }
    })();
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  async function submitComment() {
    if (!text.trim() || !userId || !user || submitting) return;
    setSubmitting(true);
    const optimistic: Comment = {
      id: Date.now(),
      postId: post.id,
      commenterId: userId,
      commenter: { userName: user.userName, profileImg: user.profileImg },
      content: text.trim(),
      createdAt: new Date(),
      likesCount: 0,
      isLiked: false,
    };
    setComments((prev) => [optimistic, ...prev]);
    setText("");
    try {
      const token = await getToken();
      const created = await postComment(
        { content: optimistic.content, commenterId: userId, postId: post.id },
        token,
      );
      console.log(created);
      setComments((prev) =>
        prev.map((c) => (c.id === optimistic.id ? created : c)),
      );
    } catch {
      setComments((prev) => prev.filter((c) => c.id !== optimistic.id));
      setText(optimistic.content);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex flex-col gap-3 pt-1">
      {/* Input */}
      <div className="flex gap-2 items-start">
        {user ? (
          <Avatar
            userName={user.userName}
            profileImg={user.profileImg}
            size="sm"
          />
        ) : (
          <div
            className="w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-xs font-medium mt-1"
            style={{
              background: "color-mix(in srgb, var(--primary) 15%, transparent)",
              color: "var(--primary)",
            }}
          >
            U
          </div>
        )}
        <div className="flex-1 relative">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submitComment();
              }
            }}
            placeholder="Write a comment…"
            rows={1}
            className="w-full px-3 py-2 text-sm rounded-xl resize-none focus:outline-none transition-colors pr-10"
            style={{
              background: "var(--bg-subtle)",
              border: "1px solid var(--border)",
              color: "var(--fg)",
              minHeight: 38,
            }}
          />
          {text.trim() && (
            <button
              onClick={submitComment}
              disabled={submitting}
              className="absolute right-2 top-1.5 p-1 rounded-lg transition-opacity disabled:opacity-50"
              style={{ color: "var(--primary)" }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-4 h-4"
              >
                <path d="M3.478 2.405a.75.75 0 0 0-.926.94l2.432 7.905H13.5a.75.75 0 0 1 0 1.5H4.984l-2.432 7.905a.75.75 0 0 0 .926.94 60.519 60.519 0 0 0 18.445-8.986.75.75 0 0 0 0-1.218A60.517 60.517 0 0 0 3.478 2.405Z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      {/* Comments list */}
      {loading ? (
        <div className="flex flex-col gap-2 pl-9">
          {[...Array(2)].map((_, i) => (
            <div
              key={i}
              className="h-10 rounded-xl animate-pulse"
              style={{ background: "var(--bg-subtle)" }}
            />
          ))}
        </div>
      ) : comments.length === 0 ? (
        <p className="text-xs pl-9" style={{ color: "var(--fg-muted)" }}>
          No comments yet. Be the first!
        </p>
      ) : (
        <div className="flex flex-col gap-2.5 pl-9">
          {comments.map((c) => (
            <div key={c.id} className="flex gap-2 items-start">
              <Avatar
                userName={c.commenter.userName}
                profileImg={c.commenter.profileImg}
                size="sm"
              />
              <div className="flex-1 min-w-0">
                <div
                  className="px-3 py-2 rounded-xl text-sm"
                  style={{ background: "var(--bg-subtle)" }}
                >
                  <span
                    className="font-medium text-xs"
                    style={{ color: "var(--fg)" }}
                  >
                    {c.commenter.userName}{" "}
                  </span>
                  <span style={{ color: "var(--fg)" }}>{c.content}</span>
                </div>
                <p
                  className="text-xs mt-0.5 pl-1"
                  style={{ color: "var(--fg-muted)" }}
                >
                  {timeAgo(c.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── PostCard ──────────────────────────────────────────────────────────────────
export default function PostCard({ post }: { post: Post }) {
  const { getToken, userId } = useAuth();
  const [liked, setLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likesCount);
  const [likeLoading, setLikeLoading] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!userId) return;
    setSaved(getSavedIds(userId).has(post.id));
  }, [userId, post.id]);

  async function handleLike() {
    if (likeLoading) return;
    setLikeLoading(true);
    const next = !liked;
    setLiked(next);
    setLikeCount((c) => c + (next ? 1 : -1));
    try {
      const token = await getToken();
      await likePost({ type: next ? "LIKE" : "UNLIKE" }, token, post.id);
    } catch {
      setLiked(!next);
      setLikeCount((c) => c + (next ? -1 : 1));
    } finally {
      setLikeLoading(false);
    }
  }

  function handleSave() {
    if (!userId) return;
    const ids = getSavedIds(userId);
    if (saved) {
      ids.delete(post.id);
    } else {
      ids.add(post.id);
    }
    setSavedIds(userId, ids);
    setSaved(!saved);
  }

  return (
    <>
      {showShare && (
        <ShareModal post={post} onClose={() => setShowShare(false)} />
      )}

      <article
        className="rounded-2xl p-4 flex flex-col gap-3"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      >
        {/* Header */}
        <div className="flex items-center gap-3">
          <Avatar
            userName={post.author.userName}
            profileImg={post.author.profileImg}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="text-sm font-medium"
                style={{ color: "var(--fg)" }}
              >
                {post.author.userName}
              </span>
              {post.groupId && (
                <>
                  <span
                    className="text-xs"
                    style={{ color: "var(--fg-muted)" }}
                  >
                    in
                  </span>
                  <a
                    href={`/groups/${post.groupId}`}
                    className="text-xs font-medium hover:underline"
                    style={{ color: "var(--primary)" }}
                  >
                    Group #{post.groupId}
                  </a>
                </>
              )}
            </div>
            <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
              {timeAgo(post.createdAt)}
            </span>
          </div>
          {post.status !== "published" && (
            <span
              className="text-xs px-2 py-0.5 rounded-full capitalize"
              style={{
                background: "var(--bg-subtle)",
                color: "var(--fg-muted)",
                border: "1px solid var(--border)",
              }}
            >
              {post.status}
            </span>
          )}
        </div>

        {/* Tags */}
        {post.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-0.5 rounded-full"
                style={{
                  background:
                    "color-mix(in srgb, var(--primary) 12%, transparent)",
                  color: "var(--primary)",
                }}
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Body */}
        <div>
          <h2
            className="text-base font-semibold leading-snug mb-1"
            style={{ color: "var(--fg)" }}
          >
            {post.title}
          </h2>
          <p
            className="text-sm leading-relaxed line-clamp-3"
            style={{ color: "var(--fg-muted)" }}
          >
            {post.content}
          </p>
        </div>

        {/* Images */}
        {post.images.length > 0 && (
          <div
            className={`grid gap-2 ${post.images.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}
          >
            {post.images.slice(0, 4).map((src, i) => (
              <img
                key={i}
                src={src}
                alt=""
                className="w-full h-48 object-cover rounded-xl"
              />
            ))}
          </div>
        )}

        {/* Actions */}
        <div
          className="flex items-center gap-1 pt-1"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          {/* Like */}
          <button
            onClick={handleLike}
            disabled={likeLoading}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors"
            style={{
              color: liked ? "#f97316" : "var(--fg-muted)",
              background: liked
                ? "color-mix(in srgb, #f97316 12%, transparent)"
                : "transparent",
            }}
            aria-label={liked ? "Unlike" : "Like"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill={liked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.8}
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12Z"
              />
            </svg>
            <span className="hidden sm:inline">
              {likeCount > 0 ? likeCount : ""}
            </span>
            <span className="sm:hidden">{likeCount > 0 ? likeCount : ""}</span>
          </button>

          {/* Comment */}
          <button
            onClick={() => setShowComments((v) => !v)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors"
            style={{
              color: showComments ? "var(--primary)" : "var(--fg-muted)",
              background: showComments
                ? "color-mix(in srgb, var(--primary) 10%, transparent)"
                : "transparent",
            }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 12.76c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.282 48.282 0 0 0 5.68-.494c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
              />
            </svg>
            <span className="hidden sm:inline">Comment</span>
          </button>

          {/* Share */}
          <button
            onClick={() => setShowShare(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors ml-auto"
            style={{ color: "var(--fg-muted)" }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.background = "var(--bg-subtle)")
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z"
              />
            </svg>
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Save */}
          <button
            onClick={handleSave}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-sm transition-colors"
            style={{ color: saved ? "var(--primary)" : "var(--fg-muted)" }}
            onMouseEnter={(e) => {
              if (!saved) e.currentTarget.style.background = "var(--bg-subtle)";
            }}
            onMouseLeave={(e) =>
              (e.currentTarget.style.background = "transparent")
            }
            aria-label={saved ? "Unsave" : "Save"}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill={saved ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={1.8}
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17.593 3.322c1.1.128 1.907 1.077 1.907 2.185V21L12 17.25 4.5 21V5.507c0-1.108.806-2.057 1.907-2.185a48.507 48.507 0 0 1 11.186 0Z"
              />
            </svg>
          </button>
        </div>

        {/* Comments section — toggleable */}
        {showComments && (
          <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
            <CommentSection post={post} />
          </div>
        )}
      </article>
    </>
  );
}
