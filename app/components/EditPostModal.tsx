"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import MentionTextarea from "@/app/components/MentionTextarea";
import { patchPost } from "@/app/lib/post";
import { getGroup, getGroupMembers } from "@/app/lib/group";
import { mapMembersToMentionUsers } from "@/app/lib/mentionDirectory";
import { uploadImage } from "@/app/util/storage";
import Post from "@/app/types/post";

function XIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-4 h-4"
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}

function ImageIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="w-5 h-5"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

/**
 * Modal for editing an existing post. Usable from anywhere a post shows up —
 * the group page, the feed, a profile, etc. — not just from inside a group.
 *
 * Tags are never free-typed here: if the post belongs to a group, the only
 * choices offered are that group's admin-defined tags (groupThemes). Posts
 * with no group have no tag source, so the tag picker is hidden for them.
 */
export default function EditPostModal({
  post,
  onClose,
  onSaved,
}: {
  post: Post;
  onClose: () => void;
  onSaved: (updated: Post) => void;
}) {
  const { getToken, userId } = useAuth();

  const [title, setTitle] = useState(post.title ?? "");
  const [content, setContent] = useState(post.content ?? "");
  const [existingImages, setExistingImages] = useState<string[]>(
    post.images ?? [],
  );
  const [newImages, setNewImages] = useState<File[]>([]);
  const [tags, setTags] = useState<string[]>(post.tags ?? []);
  const [availableTags, setAvailableTags] = useState<string[] | null>(null);
  const [scopedUsers, setScopedUsers] = useState<any[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // If this post lives in a group, pull that group's admin-curated tag list
  // so the user can only pick from existing tags — never create their own.
  useEffect(() => {
    if (!post.groupId) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getToken();
        const [group, members] = await Promise.all([
          getGroup(String(post.groupId), token),
          getGroupMembers(String(post.groupId), token),
        ]);
        if (cancelled) return;
        setAvailableTags(
          Array.isArray(group?.groupThemes) ? group.groupThemes : [],
        );
        setScopedUsers(mapMembersToMentionUsers(members));
      } catch {
        if (!cancelled) setAvailableTags([]);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [post.groupId]);

  function toggleTag(tag: string) {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  }

  function handleFile(file: File) {
    setNewImages((prev) => [...prev, file]);
  }

  async function handleSave() {
    if (!title.trim() || !userId) return;
    setSaving(true);
    try {
      const token = await getToken();
      let uploadedUrls: string[] = [];
      if (newImages.length > 0) {
        setUploading(true);
        uploadedUrls = await Promise.all(
          newImages.map(async (image) => {
            const uploaded = await uploadImage({
              file: image,
              bucket: "pancit-canton-sns",
              path: `post/${post.id}/${Date.now()}-${image.name}.jpg`,
            });
            if (!uploaded) throw new Error("Upload failed");
            return uploaded;
          }),
        );
        setUploading(false);
      }

      const updated = await patchPost(
        {
          title: title.trim(),
          content: content.trim(),
          tags,
          images: [...existingImages, ...uploadedUrls],
          authorId: userId,
        },
        post.id,
        token,
      );
      onSaved({ ...post, ...updated });
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSaving(false);
      setUploading(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      style={{ background: "rgba(0,0,0,0.65)" }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl sm:rounded-2xl flex flex-col max-h-[90vh]"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0"
          style={{ borderBottom: "1px solid var(--border)" }}
        >
          <h3 className="text-sm font-semibold" style={{ color: "var(--fg)" }}>
            Edit post
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg"
            style={{ color: "var(--fg-muted)" }}
          >
            <XIcon />
          </button>
        </div>

        <div className="overflow-y-auto flex-1 px-5 py-4 flex flex-col gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (required)"
            className="w-full text-sm font-semibold bg-transparent focus:outline-none"
            style={{
              color: "var(--fg)",
              borderBottom: "1px solid var(--border)",
              paddingBottom: 8,
            }}
          />

          <MentionTextarea
            value={content}
            onChange={setContent}
            placeholder="What's happening? Use @ to mention someone"
            rows={4}
            className="w-full text-sm bg-transparent resize-none focus:outline-none"
            style={{ color: "var(--fg)" }}
            scopedUsers={scopedUsers.length ? scopedUsers : undefined}
          />

          {/* Images */}
          {existingImages.length + newImages.length > 0 && (
            <div className="grid grid-cols-2 gap-1.5">
              {existingImages.map((url, i) => (
                <div key={`e-${i}`} className="relative group">
                  <img
                    src={url}
                    alt=""
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    onClick={() =>
                      setExistingImages((p) => p.filter((_, j) => j !== i))
                    }
                    className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: "rgba(0,0,0,0.7)", color: "#fff" }}
                  >
                    ×
                  </button>
                </div>
              ))}
              {newImages.map((file, i) => (
                <div key={`n-${i}`} className="relative group">
                  <img
                    src={URL.createObjectURL(file)}
                    alt=""
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    onClick={() =>
                      setNewImages((p) => p.filter((_, j) => j !== i))
                    }
                    className="absolute top-1 right-1 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                    style={{ background: "rgba(0,0,0,0.7)", color: "#fff" }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Tags — only ever a picker over the group's admin-defined tags */}
          {post.groupId != null && (
            <div>
              <p
                className="text-xs font-medium mb-1.5"
                style={{ color: "var(--fg-muted)" }}
              >
                Tags
              </p>
              {availableTags === null ? (
                <p className="text-xs" style={{ color: "var(--fg-subtle)" }}>
                  Loading tags…
                </p>
              ) : availableTags.length === 0 ? (
                <p className="text-xs" style={{ color: "var(--fg-subtle)" }}>
                  This group's admin hasn't added any tags yet.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {availableTags.map((tag) => {
                    const active = tags.includes(tag);
                    return (
                      <button
                        key={tag}
                        onClick={() => toggleTag(tag)}
                        className="text-xs px-2.5 py-1 rounded-full font-medium transition-colors"
                        style={
                          active
                            ? {
                                background: "var(--primary)",
                                color: "var(--primary-fg)",
                              }
                            : {
                                background: "var(--bg-subtle)",
                                color: "var(--fg-muted)",
                                border: "1px solid var(--border)",
                              }
                        }
                      >
                        #{tag}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />

        <div
          className="flex items-center gap-2 px-5 py-3 shrink-0"
          style={{ borderTop: "1px solid var(--border)" }}
        >
          <button
            onClick={() => fileRef.current?.click()}
            className="p-2 rounded-full"
            style={{ color: "var(--primary)" }}
            title="Add image"
          >
            <ImageIcon />
          </button>
          <div className="flex-1" />
          <button
            onClick={onClose}
            className="text-xs px-3 py-1.5 rounded-full font-medium"
            style={{
              color: "var(--fg-muted)",
              border: "1px solid var(--border)",
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || uploading || !title.trim()}
            className="text-xs px-4 py-1.5 rounded-full font-medium transition-opacity disabled:opacity-40"
            style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
          >
            {uploading ? "Uploading…" : saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
