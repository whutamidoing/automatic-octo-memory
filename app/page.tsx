"use client";
import { useCallback, useState, useEffect } from "react";
import { useAuth, getToken } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import PostCard from "./components/PostCard";
import Post from "@/app/types/post";
import { getPosts, postPost } from "@/app/lib/post";
import { uploadImage } from "./util/storage";
import { getUser } from "./lib/user";
import User from "./types/user";
import { useUser } from "@clerk/nextjs";

function Form() {
  const [draftContent, setDraftContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [imageInput, setImageInput] = useState<any>("");
  const [draftImages, setDraftImages] = useState<any[]>([]);

  const { user, isLoaded } = useUser();

  const createPost = async () => {
    try {
      if (!draftContent && draftImages.length === 0) return;
      const token = await getToken();

      let uploadedImageUrls: string[] = [];

      if (draftImages.length > 0) {
        if (!user) {
          console.log("no user 1");
          return;
        }
        console.log("draftImages");
        uploadedImageUrls = await Promise.all(
          draftImages.map(async (image, i) => {
            const uploaded = await uploadImage({
              file: image,
              bucket: "pancit-canton-sns",
              path: `user/${user.id}/post-${Date.now()}-${i}.jpg`,
            });

            if (!uploaded) throw new Error("Upload failed");

            return uploaded;
          }),
        );
      }
      if (!user) {
        console.log("no user 2");
        return;
      }
      console.log("creating post");
      await postPost(
        {
          title: `${user.username}-${Date.now()}`,
          content: draftContent,
          tags: draftTags,
          images: uploadedImageUrls,
          status: "published",
          authorId: user.id,
        },
        token,
      );
    } catch (err: any) {
      console.log(err);
    }
  };

  return (
    <form className="max-w-sm mx-auto space-y-4">
      <div>
        <label className="block mb-2.5 text-sm font-medium text-heading">
          Content
        </label>
        <textarea
          id="form-content"
          className="bg-neutral border rounded-xl text-heading text-sm rounded-base focus:ring-brand focus:border-brand block w-full px-3.5 py-3 shadow-xs placeholder:text-body scrollbar-thin scrollbar-thumb-neutral scrollbar-track-transparent"
          placeholder=""
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
        />
      </div>
      <div>
        <label className="block mb-2.5 text-sm font-medium text-heading">
          Add Tags
        </label>
        <div className="flex gap-2 flex-wrap mb-3">
          {draftTags.map((tag, index) => (
            <div
              key={tag}
              className="p-1.5 px-3 bg-neutral rounded-full text-xs cursor-pointer"
              onClick={() => {
                const newTags = [...draftTags];
                newTags.splice(index, 1);
                setDraftTags(newTags);
              }}
            >
              <span>{tag}</span>
            </div>
          ))}
        </div>
        <input
          type="text"
          id="visitors"
          className="bg-neutral border rounded-full text-heading text-sm rounded-base focus:ring-brand focus:border-brand block w-full px-3 py-2.5 shadow-xs placeholder:text-body mb-3"
          placeholder=""
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
        />
        <button
          type="button"
          className="bg-neutral hover:brightness-80 text-xs py-1 px-3.5 ml-2 rounded mb-5"
          onClick={() => {
            if (tagInput.trim() !== "") {
              setDraftTags([...draftTags, tagInput.trim()]);
              setTagInput("");
            }
          }}
        >
          Add Tag
        </button>
        <div>
          <label className="block mb-2.5 text-sm font-medium text-heading">
            Add Images
          </label>
          <div className="flex gap-2 flex-wrap mb-3">
            {draftImages.map((image, index) => (
              <img
                key={index}
                src={URL.createObjectURL(image)}
                alt={`Draft ${index}`}
                className="w-32 h-32 object-cover rounded-2xl"
              />
            ))}
          </div>
          <input
            type="file"
            id="visitors"
            className="bg-neutral border rounded-full text-heading text-sm rounded-base focus:ring-brand focus:border-brand block w-full px-3 py-2.5 shadow-xs placeholder:text-body mb-3"
            placeholder=""
            onChange={(e) => setImageInput(e.target.files?.[0] || null)}
          />
          <button
            type="button"
            className="bg-neutral hover:brightness-80 text-xs py-1 px-3.5 ml-2 rounded mb-5"
            onClick={() => {
              if (imageInput) {
                setDraftImages([...draftImages, imageInput]);
                setImageInput(null);
              }
            }}
          >
            Add Image
          </button>
        </div>
        <div>
          <button
            type="button"
            className="bg-neutral hover:brightness-80 text-sm py-1 px-3.5 ml-2 rounded w-full"
            onClick={() => {
              createPost();
              setDraftContent("");
              setDraftTags([]);
              setDraftImages([]);
            }}
          >
            Submit
          </button>
        </div>
      </div>
    </form>
  );
}

export default function Home() {
  const [feed, setFeed] = useState<Array<any>>([]);
  const { theme, setTheme } = useTheme();
  const { userId, signOut, getToken } = useAuth();

  const fetchPosts = async () => {
    try {
      const token = await getToken();

      const userFeed = await getPosts(token);

      setFeed(userFeed);
    } catch (err) {
      console.error("FETCH POSTS ERROR:", err);
    }
  };

  useEffect(
    useCallback(() => {
      fetchPosts();
    }, []),
    [],
  );

  if (!userId) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center p-24">
      <Form />
      <br />
      <h1 className="text-2xl font-bold mb-6">Post Feed</h1>
      <div className="flex gap-4 flex-col">
        {feed.map((post: Post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
      <br />
      <div className="flex gap-4">
        <button
          className="bg-alt hover:brightness-80font-bold py-2 px-4 rounded"
          onClick={() => {
            signOut();
          }}
        >
          Logout
        </button>
        <button
          className="bg-alt hover:brightness-80font-bold py-2 px-4 rounded"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          Toggle Theme: {theme === "dark" ? "Light" : "Dark"}
        </button>
        <button
          className="bg-alt hover:brightness-80font-bold py-2 px-4 rounded"
          onClick={() => fetchPosts()}
        >
          Fetch
        </button>
      </div>
    </div>
  );
}
