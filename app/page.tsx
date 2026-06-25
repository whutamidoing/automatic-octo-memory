"use client";
import { useCallback, useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import PostCard from "./components/PostCard";
import RightSidebar from "./components/RightSidebar";
import Post from "@/app/types/post";
import { getPosts } from "@/app/lib/post";

export default function Home() {
  const [feed, setFeed] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const { userId, getToken } = useAuth();

  const fetchPosts = useCallback(async () => {
    try {
      setLoading(true);
      const token = await getToken();
      const userFeed = await getPosts(token);
      setFeed(Array.isArray(userFeed) ? userFeed : []);
    } catch (err) {
      console.error("FETCH POSTS ERROR:", err);
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { fetchPosts(); }, [fetchPosts]);

  if (!userId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
        <h1 className="text-2xl font-semibold" style={{ color: "var(--fg)" }}>Sign in to view your feed</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--fg-muted)" }}>Connect with friends and discover posts.</p>
      </div>
    );
  }

  return (
    <>
      {/* Main content — responsive margins:
          - mobile: no margins (sidebars hidden)
          - md: left margin for NavBar only
          - lg: both sidebars visible */}
      <main className="min-h-screen md:ml-56 lg:mr-64">
        <div className="max-w-xl mx-auto py-6 px-4 flex flex-col gap-4">
          {loading ? (
            [...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-48 rounded-2xl animate-pulse"
                style={{ background: "var(--bg-subtle)" }}
              />
            ))
          ) : feed.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-base" style={{ color: "var(--fg-muted)" }}>No posts yet.</p>
              <p className="text-sm mt-1" style={{ color: "var(--fg-muted)" }}>
                Follow some people or groups to see their posts here.
              </p>
            </div>
          ) : (
            feed.map((post: Post) => <PostCard key={post.id} post={post} />)
          )}
        </div>
      </main>

      {/* Right sidebar only visible on lg+ */}
      <div className="hidden lg:block">
        <RightSidebar />
      </div>
    </>
  );
}
