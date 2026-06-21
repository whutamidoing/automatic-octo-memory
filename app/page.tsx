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

function Form({ onCreate }: { onCreate: () => Promise<void> }) {
  const [draftContent, setDraftContent] = useState("");
  const [tagInput, setTagInput] = useState("");
  const [draftTags, setDraftTags] = useState<string[]>([]);
  const [draftImages, setDraftImages] = useState<File[]>([]);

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
      onCreate();
    } catch (err: any) {
      console.log(err);
    }
  };

  return (
    <form className="space-y-4 w-full">
      <div>
        <label className="block mb-2.5 text-sm font-medium text-heading">
          Content
        </label>
        <textarea
          id="form-content"
          className="bg-neutral border text-heading text-sm rounded-2xl focus:ring-brand focus:border-brand block w-full px-3.5 py-3 shadow-xs placeholder:text-body scrollbar-thin scrollbar-thumb-neutral scrollbar-track-transparent"
          placeholder=""
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
        />
      </div>
      <div className="flex flex-col">
        <label className="block mb-2.5 text-sm font-medium text-heading">
          Add Tags
        </label>
        <div className="flex flex-row gap-2 flex-wrap mb-3">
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
        <div className="self-start">
          <input
            type="text"
            id="visitors"
            className="bg-neutral border self-start rounded-full text-heading text-xs focus:ring-brand focus:border-brand block px-2 py-1.5 shadow-xs placeholder:text-body mb-3"
            placeholder=""
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
          />
        </div>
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
      </div>
      <div>
        <label className="block mb-2.5 text-sm font-medium text-heading">
          Add Images
        </label>
        <div className="flex gap-2 flex-wrap mb-3">
          {draftImages.map((image, index) => (
            <div
              className="cursor-pointer"
              key={index}
              onClick={() => {
                const newImages = [...draftImages];
                newImages.splice(index, 1);
                setDraftImages(newImages);
              }}
            >
              <img
                src={URL.createObjectURL(image)}
                alt={`Draft ${index}`}
                className="w-32 h-32 object-cover rounded-2xl"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center w-full">
          <label className="flex flex-col items-center justify-center w-full h-64 bg-neutral border border-primary border-dashed rounded-2xl cursor-pointer hover:bg-neutral-tertiary-medium">
            <div className="flex flex-col items-center justify-center text-muted pt-5 pb-6">
              <svg
                className="w-8 h-8 mb-4"
                aria-hidden="true"
                xmlns="http://www.w3.org/2000/svg"
                width="24"
                height="24"
                fill="none"
                viewBox="0 0 24 24"
              >
                <path
                  stroke="currentColor"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M15 17h3a3 3 0 0 0 0-6h-.025a5.56 5.56 0 0 0 .025-.5A5.5 5.5 0 0 0 7.207 9.021C7.137 9.017 7.071 9 7 9a4 4 0 1 0 0 8h2.167M12 19v-9m0 0-2 2m2-2 2 2"
                />
              </svg>
              <p className="mb-2 text-sm">
                <span className="font-semibold">Click to upload</span> or drag
                and drop
              </p>
              <p className="text-xs">SVG, PNG, JPG or GIF (MAX. 800x400px)</p>
            </div>
            <input
              id="dropzone-file"
              type="file"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;

                setDraftImages((prev) => [...prev, file]);
              }}
            />
          </label>
        </div>
      </div>
      <br />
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
    <div className="flex  min-h-screen flex-col items-center p-24">
      <Form onCreate={fetchPosts} />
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
