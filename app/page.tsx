"use client";
import { useCallback, useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import PostCard from "./components/PostCard";
import Post from "@/app/types/post";
import { getPosts } from "@/app/lib/post";

export default function Home() {
  const [feed, setFeed] = useState<Array<any>>([]);
  const { theme, setTheme } = useTheme();
  const { userId, signOut, getToken } = useAuth();

  const fetchPosts = async () => {
    const token = await getToken();
    const userFeed = await getPosts(token);
    setFeed(userFeed);
  };

  useEffect(
    useCallback(() => {
      fetchPosts();
    }, []),
  );

  if (!userId) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-24">
        <h1 className="text-4xl font-bold">
          You must be signed in to view this page.
        </h1>
      </div>
    );
  }
  const post: Post = {
    id: 1,
    title: "Hello World",
    content: "This is a sample post.",
    authorId: userId,
    author: {
      userName: "string",
      profileImg: "string",
    },
    subject: "string",
    createdAt: new Date(),
    groupId: null,
    status: "published",
    userId: userId,
    images: [],
    tags: [],
    likesCount: 0,
    isLiked: false,
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-between p-24">
      <div>
        {/* <PostCard post={post} /> */}
        {feed.map((post: Post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
      <div className="flex gap-4">
        <button
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          onClick={() => {
            signOut();
          }}
        >
          Logout
        </button>
        <button
          className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          Toggle Theme: {theme === "dark" ? "Light" : "Dark"}
        </button>
      </div>
    </div>
  );
}
