"use client";
import { useEffect, useRef, useState } from "react";
import { useAuth, useUser } from "@clerk/nextjs";
import { getUser, patchUser, PatchUserRequest } from "@/app/lib/user";
import { getPostsByAuthor } from "@/app/lib/post";
import PostCard from "@/app/components/PostCard";
import PageShell from "@/app/components/PageShell";
import User from "@/app/types/user";
import Post from "@/app/types/post";

// ── Derive @username from whichever OAuth provider they used ──────────────────
function getOAuthUsername(clerkUser: ReturnType<typeof useUser>["user"]): string {
  if (!clerkUser) return "";

  if (clerkUser.username) return clerkUser.username;

  for (const account of clerkUser.externalAccounts ?? []) {
    const provider = account.provider?.toLowerCase() ?? "";

    if (provider.includes("github") && account.username) return account.username;
    if (provider.includes("google") && account.emailAddress) {
      return account.emailAddress.split("@")[0].replace(/[^a-z0-9_]/gi, "_");
    }
    if (provider.includes("facebook") && account.username) return account.username;
    if (provider.includes("facebook") && account.firstName) {
      return `${account.firstName}${account.lastName ?? ""}`.toLowerCase().replace(/\s+/g, "_");
    }
  }

  const email = clerkUser.primaryEmailAddress?.emailAddress ?? "";
  return email ? email.split("@")[0].replace(/[^a-z0-9_]/gi, "_") : clerkUser.id;
}

// ── Provider badge ────────────────────────────────────────────────────────────
function ProviderBadge({ provider }: { provider: string }) {
  const p = provider.toLowerCase();
  const label = p.includes("github") ? "GitHub"
    : p.includes("google") ? "Google"
    : p.includes("facebook") ? "Facebook"
    : provider;

  const icon = p.includes("github") ? (
    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.1 3.3 9.42 7.88 10.95.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.54-3.88-1.54-.52-1.34-1.28-1.7-1.28-1.7-1.04-.72.08-.7.08-.7 1.15.08 1.75 1.18 1.75 1.18 1.02 1.75 2.68 1.24 3.33.95.1-.74.4-1.24.72-1.53-2.55-.29-5.23-1.28-5.23-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.15 1.18a10.9 10.9 0 0 1 5.74 0c2.18-1.49 3.14-1.18 3.14-1.18.63 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.13v3.16c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
    </svg>
  ) : p.includes("google") ? (
    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="currentColor">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84Z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z" fill="#EA4335"/>
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className="w-3 h-3" fill="#1877F2">
      <path d="M24 12.073C24 5.405 18.627 0 12 0S0 5.405 0 12.073C0 18.1 4.388 23.094 10.125 24v-8.437H7.078v-3.49h3.047V9.41c0-3.025 1.793-4.697 4.533-4.697 1.312 0 2.686.236 2.686.236v2.971h-1.513c-1.491 0-1.956.93-1.956 1.887v2.266h3.328l-.532 3.49h-2.796V24C19.612 23.094 24 18.1 24 12.073Z"/>
    </svg>
  );

  return (
    <span
      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full"
      style={{ background: "var(--bg-subtle)", color: "var(--fg-muted)", border: "1px solid var(--border)" }}
    >
      {icon} {label}
    </span>
  );
}

// ── Camera icon overlay ───────────────────────────────────────────────────────
function CameraIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
      <circle cx="12" cy="13" r="4"/>
    </svg>
  );
}

// ── Input helper ──────────────────────────────────────────────────────────────
function Field({
  label,
  value,
  onChange,
  placeholder,
  multiline,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
  maxLength?: number;
}) {
  const base =
    "w-full px-3 py-2 text-sm rounded-lg focus:outline-none transition-colors";
  const style = {
    background: "var(--bg)",
    border: "1px solid var(--border)",
    color: "var(--fg)",
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1">
        <label className="text-xs font-medium" style={{ color: "var(--fg-muted)" }}>{label}</label>
        {maxLength && (
          <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      {multiline ? (
        <textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          rows={3}
          maxLength={maxLength}
          className={`${base} resize-none`}
          style={style}
        />
      ) : (
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          maxLength={maxLength}
          className={base}
          style={style}
        />
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function ProfilePage() {
  const { userId, getToken } = useAuth();
  const { user: clerkUser } = useUser();

  const [user, setUser] = useState<User | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [form, setForm] = useState<PatchUserRequest>({});
  const [profilePreview, setProfilePreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  const [bannerHover, setBannerHover] = useState(false);
  const [avatarHover, setAvatarHover] = useState(false);

  const profileInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const oauthUsername = getOAuthUsername(clerkUser);
  const provider = clerkUser?.externalAccounts?.[0]?.provider ?? "";

  // Fetch user + posts
  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const [userData, postsData] = await Promise.allSettled([
          getUser(userId),
          (async () => {
            const token = await getToken();
            return getPostsByAuthor(userId, token);
          })(),
        ]);
        if (userData.status === "fulfilled") setUser(userData.value);
        if (postsData.status === "fulfilled")
          setPosts(Array.isArray(postsData.value) ? postsData.value : []);
      } finally {
        setLoadingUser(false);
        setLoadingPosts(false);
      }
    })();
  }, [userId]);

  function startEdit() {
    if (!user) return;
    setForm({
      fName: user.fname ?? "",
      lName: user.lName ?? "",
      bio: user.bio ?? "",
    });
    setProfilePreview(null);
    setBannerPreview(null);
    setSaveError(null);
    setEditing(true);
  }

  function handleImageFile(
    file: File,
    setPreview: (url: string) => void,
    field: "profileImg" | "bannerImg"
  ) {
    const url = URL.createObjectURL(file);
    setPreview(url);
    // Store the object URL in form; on real upload you'd convert to base64 or upload to storage
    setForm((f) => ({ ...f, [field]: url }));
  }

  async function saveEdit() {
    if (!userId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const updated = await patchUser(form, userId, () => {});
      setUser(updated);
      setEditing(false);
      setProfilePreview(null);
      setBannerPreview(null);
    } catch (e: any) {
      setSaveError(e?.message ?? "Failed to save. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  const displayName =
    user?.fname && user?.lName
      ? `${user.fname} ${user.lName}`
      : user?.fname || user?.userName || oauthUsername;

  const initials = (displayName ?? oauthUsername ?? "??").slice(0, 2).toUpperCase();

  // Resolve which avatar src to show
  const avatarSrc = editing
    ? profilePreview || clerkUser?.imageUrl || null
    : (user as any)?.profileImg || clerkUser?.imageUrl || null;

  // Resolve banner src
  const bannerSrc = editing
    ? bannerPreview || (user as any)?.bannerImg || null
    : (user as any)?.bannerImg || null;

  return (
    <PageShell title="Profile">
      {/* Hidden file inputs */}
      <input
        ref={profileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImageFile(file, setProfilePreview, "profileImg");
          e.target.value = "";
        }}
      />
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImageFile(file, setBannerPreview, "bannerImg");
          e.target.value = "";
        }}
      />

      {/* ── Profile card ── */}
      <div
        className="rounded-2xl overflow-hidden mb-6"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      >
        {/* Banner */}
        <div
          className="h-28 relative"
          style={{
            background: "linear-gradient(135deg, color-mix(in srgb, var(--primary) 40%, transparent), color-mix(in srgb, var(--primary) 10%, transparent))",
            cursor: editing ? "pointer" : "default",
          }}
          onMouseEnter={() => editing && setBannerHover(true)}
          onMouseLeave={() => setBannerHover(false)}
          onClick={() => editing && bannerInputRef.current?.click()}
        >
          {bannerSrc && (
            <img
              src={bannerSrc}
              alt=""
              className="absolute inset-0 w-full h-full object-cover"
              onError={(e) => (e.currentTarget.style.display = "none")}
            />
          )}
          {/* Banner hover overlay */}
          {editing && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-1 transition-opacity duration-150"
              style={{
                opacity: bannerHover ? 1 : 0,
                background: "rgba(0,0,0,0.45)",
                color: "#fff",
              }}
            >
              <CameraIcon />
              <span className="text-xs font-medium">Change banner</span>
            </div>
          )}
        </div>

        <div className="px-5 pb-5">
          {/* Avatar row */}
          <div className="-mt-10 mb-4 flex items-end justify-between">
            {/* Avatar with hover overlay */}
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center text-2xl font-semibold border-4 relative overflow-hidden"
              style={{
                background: "color-mix(in srgb, var(--primary) 20%, var(--bg))",
                color: "var(--primary)",
                borderColor: "var(--bg)",
                cursor: editing ? "pointer" : "default",
                flexShrink: 0,
              }}
              onMouseEnter={() => editing && setAvatarHover(true)}
              onMouseLeave={() => setAvatarHover(false)}
              onClick={() => editing && profileInputRef.current?.click()}
            >
              {initials}
              {avatarSrc && (
                <img
                  src={avatarSrc}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              {/* Avatar hover overlay */}
              {editing && (
                <div
                  className="absolute inset-0 flex flex-col items-center justify-center gap-0.5 transition-opacity duration-150"
                  style={{
                    opacity: avatarHover ? 1 : 0,
                    background: "rgba(0,0,0,0.5)",
                    color: "#fff",
                  }}
                >
                  <CameraIcon />
                  <span className="text-[10px] font-medium leading-tight text-center px-1">Edit photo</span>
                </div>
              )}
            </div>

            {!editing ? (
              <button
                onClick={startEdit}
                className="px-4 py-1.5 text-sm rounded-lg transition-colors"
                style={{ border: "1px solid var(--border)", color: "var(--fg)", background: "var(--bg)" }}
                onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg-subtle)")}
                onMouseLeave={(e) => (e.currentTarget.style.background = "var(--bg)")}
              >
                Edit profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditing(false); setProfilePreview(null); setBannerPreview(null); }}
                  className="px-4 py-1.5 text-sm rounded-lg transition-colors"
                  style={{ border: "1px solid var(--border)", color: "var(--fg-muted)", background: "var(--bg)" }}
                >
                  Cancel
                </button>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="px-4 py-1.5 text-sm rounded-lg font-medium transition-opacity disabled:opacity-50"
                  style={{ background: "var(--primary)", color: "var(--primary-fg)" }}
                >
                  {saving ? "Saving…" : "Save changes"}
                </button>
              </div>
            )}
          </div>

          {/* ── View mode ── */}
          {!editing && (
            loadingUser ? (
              <div className="flex flex-col gap-2">
                <div className="h-5 w-40 rounded animate-pulse" style={{ background: "var(--bg-subtle)" }} />
                <div className="h-4 w-24 rounded animate-pulse" style={{ background: "var(--bg-subtle)" }} />
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg font-semibold" style={{ color: "var(--fg)" }}>
                    {displayName}
                  </h2>
                  {provider && <ProviderBadge provider={provider} />}
                </div>
                <p className="text-sm mt-0.5" style={{ color: "var(--fg-muted)" }}>
                  @{oauthUsername || user?.userName}
                </p>
                {user?.bio && (
                  <p className="text-sm mt-2 leading-relaxed" style={{ color: "var(--fg)" }}>
                    {user.bio}
                  </p>
                )}
              </div>
            )
          )}

          {/* ── Edit mode ── */}
          {editing && (
            <div className="flex flex-col gap-4 mt-2">
              {/* Username — read-only */}
              <div>
                <label className="text-xs font-medium block mb-1" style={{ color: "var(--fg-muted)" }}>
                  Username
                </label>
                <div
                  className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
                  style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)", color: "var(--fg-muted)" }}
                >
                  <span>@{oauthUsername || user?.userName}</span>
                  <span
                    className="ml-auto text-xs px-1.5 py-0.5 rounded"
                    style={{ background: "var(--border)", color: "var(--fg-muted)" }}
                  >
                    from {provider.includes("github") ? "GitHub" : provider.includes("google") ? "Google" : provider.includes("facebook") ? "Facebook" : "sign-in"}
                  </span>
                </div>
                <p className="text-xs mt-1" style={{ color: "var(--fg-muted)" }}>
                  Your username is set by your sign-in provider and can't be changed here.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field
                  label="First name"
                  value={form.fName ?? ""}
                  onChange={(v) => setForm((f) => ({ ...f, fName: v }))}
                  placeholder="Jane"
                  maxLength={50}
                />
                <Field
                  label="Last name"
                  value={form.lName ?? ""}
                  onChange={(v) => setForm((f) => ({ ...f, lName: v }))}
                  placeholder="Smith"
                  maxLength={50}
                />
              </div>

              <Field
                label="Bio"
                value={form.bio ?? ""}
                onChange={(v) => setForm((f) => ({ ...f, bio: v }))}
                placeholder="Tell people a bit about yourself…"
                multiline
                maxLength={200}
              />

              {saveError && (
                <p className="text-xs rounded-lg px-3 py-2" style={{ background: "color-mix(in srgb, #ef4444 10%, transparent)", color: "#ef4444" }}>
                  {saveError}
                </p>
              )}
            </div>
          )}

          {/* Stats row */}
          <div
            className="flex gap-6 mt-4 pt-4"
            style={{ borderTop: "1px solid var(--border)" }}
          >
            <div>
              <span className="text-sm font-semibold" style={{ color: "var(--fg)" }}>{posts.length}</span>
              <span className="text-xs ml-1" style={{ color: "var(--fg-muted)" }}>posts</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Posts ── */}
      <h3 className="text-xs font-medium uppercase tracking-wider mb-3" style={{ color: "var(--fg-muted)" }}>
        Posts
      </h3>
      {loadingPosts ? (
        <div className="flex flex-col gap-4">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="h-40 rounded-2xl animate-pulse" style={{ background: "var(--bg-subtle)" }} />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <p className="text-sm text-center py-10" style={{ color: "var(--fg-muted)" }}>No posts yet.</p>
      ) : (
        <div className="flex flex-col gap-4">
          {posts.map((post) => <PostCard key={post.id} post={post} />)}
        </div>
      )}
    </PageShell>
  );
}
