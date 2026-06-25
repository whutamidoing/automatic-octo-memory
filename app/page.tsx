"use client";
import { useCallback, useState, useEffect } from "react";
import { useAuth, getToken } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import PostCard from "./components/PostCard";
import Post from "@/app/types/post";
import { getPosts, postPost, deletePost } from "@/app/lib/post";
import { uploadImage } from "./util/storage";
import { getUser } from "./lib/user";
import User from "./types/user";
import { useUser } from "@clerk/nextjs";
import { createGroup, deleteGroup, getGroups } from "./lib/group";
import Group from "./types/group";

function GroupForm({ onCreate }: { onCreate: () => Promise<void> }) {
  const [draftGroupName, setGroupName] = useState<string>("");
  const [draftDescription, setDescription] = useState<string>("");
  const [draftImage, setImage] = useState<File | null>(null);
  const [draftBanner, setBanner] = useState<File | null>(null);

  const handleCreateGroup = async () => {
    try {
      if (!draftDescription || !draftImage || !draftBanner) return;
      const token = await getToken();

      const uploadedImage = await uploadImage({
        file: draftImage,
        bucket: "pancit-canton-sns",
        path: `group/${draftGroupName}/group-image.jpg`,
      });

      if (!uploadedImage) throw new Error("Image Upload failed");

      const uploadedBanner = await uploadImage({
        file: draftImage,
        bucket: "pancit-canton-sns",
        path: `group/${draftGroupName}/banner.jpg`,
      });

      if (!uploadedBanner) throw new Error("Banner Upload failed");
      await createGroup(
        {
          groupName: draftGroupName,
          description: draftDescription,
          groupImg: uploadedImage,
          bannerImg: uploadedBanner,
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
      <div className="flex flex-col">
        <label className="block mb-2.5 font-bold text-heading">
          Group Name
        </label>
        <input
          type="text"
          id="visitors"
          className="bg-neutral border self-start rounded-full text-heading text-xs focus:ring-brand focus:border-brand block px-2 py-1.5 shadow-xs placeholder:text-body mb-3"
          placeholder=""
          value={draftGroupName}
          onChange={(e) => setGroupName(e.target.value)}
        />
      </div>
      <div>
        <label className="block mb-2.5 font-bold text-heading">
          Description
        </label>
        <textarea
          id="form-content"
          className="bg-neutral border text-heading text-sm rounded-2xl focus:ring-brand focus:border-brand block w-full px-3.5 py-3 shadow-xs placeholder:text-body scrollbar-thin scrollbar-thumb-neutral scrollbar-track-transparent"
          placeholder=""
          value={draftDescription}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div>
        <label className="block mb-2.5 font-bold text-heading">
          Group Image
        </label>
        <div className="flex gap-2 flex-wrap mb-3">
          <div className="cursor-pointer" onClick={() => setImage(null)}>
            {draftImage && (
              <img
                src={URL.createObjectURL(draftImage)}
                alt="group image"
                className="w-32 h-32 object-cover rounded-2xl"
              />
            )}
          </div>
        </div>
        <input
          id="file"
          type="file"
          className="text-xs"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            setImage(file);
          }}
        />
      </div>
      <div>
        <label className="block mb-2.5 font-bold text-heading">
          Group Banner
        </label>
        <div className="flex gap-2 flex-wrap mb-3">
          <div className="cursor-pointer" onClick={() => setImage(null)}>
            {draftBanner && (
              <img
                src={URL.createObjectURL(draftBanner)}
                alt="group image"
                className="w-32 h-32 object-cover rounded-2xl"
              />
            )}
          </div>
        </div>
        <input
          id="file"
          type="file"
          className="text-xs"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;

            setBanner(file);
          }}
        />
      </div>
      <br />
      <div>
        <button
          type="button"
          className="bg-neutral hover:brightness-80 text-sm py-1 px-3.5 ml-2 rounded w-full"
          onClick={() => {
            handleCreateGroup();
            setGroupName("");
            setDescription("");
            setImage(null);
            setBanner(null);
          }}
        >
          Submit
        </button>
      </div>
    </form>
  );
}

function PostForm({ onCreate }: { onCreate: () => Promise<void> }) {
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
        <label className="block mb-2.5 font-bold text-heading">Content</label>
        <textarea
          id="form-content"
          className="bg-neutral border text-heading text-sm rounded-2xl focus:ring-brand focus:border-brand block w-full px-3.5 py-3 shadow-xs placeholder:text-body scrollbar-thin scrollbar-thumb-neutral scrollbar-track-transparent"
          placeholder=""
          value={draftContent}
          onChange={(e) => setDraftContent(e.target.value)}
        />
      </div>
      <div className="flex flex-col">
        <label className="block mb-2.5 font-bold text-heading">Add Tags</label>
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
        <input
          type="text"
          id="visitors"
          className="bg-neutral border self-start rounded-full text-heading text-xs focus:ring-brand focus:border-brand block px-2 py-1.5 shadow-xs placeholder:text-body mb-3"
          placeholder=""
          value={tagInput}
          onChange={(e) => setTagInput(e.target.value)}
        />
        <button
          type="button"
          className="bg-neutral hover:brightness-80 text-xs py-1 px-3.5 rounded mb-5 self-start"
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
        <label className="block mb-2.5 font-bold text-heading">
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
  const [groupFeed, setGroupFeed] = useState<Array<any>>([]);
  const { theme, setTheme } = useTheme();
  const { userId, signOut, getToken } = useAuth();

  const fetchPosts = async () => {
    try {
      const token = await getToken();

      const userFeed = await getPosts(token);

      setFeed(userFeed);
    } catch (err) {
      console.error("FETCH POSTS ERROR: ", err);
    }
  };

  const fetchGroups = async () => {
    try {
      const token = await getToken();

      const groupFeed = await getGroups(token);

      setGroupFeed(groupFeed);
    } catch (err) {
      console.error("FETCH GROUPS ERROR: ", err);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      const token = await getToken();
      await deletePost(id, token);

      fetchPosts();
    } catch (err) {
      console.error("DELETE POSTS ERROR: ", err);
    }
  };

  const handleDeleteGroup = async (id: number) => {
    try {
      const token = await getToken();
      await deleteGroup(id, token);

      fetchGroups();
    } catch (err) {
      console.error("DELETE GROUP ERROR: ", err);
    }
  };

  useEffect(
    useCallback(() => {
      fetchPosts();
      fetchGroups();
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
      <PostForm onCreate={fetchPosts} />
      <br />
      <h1 className="text-2xl font-bold mb-6">Post Feed</h1>
      <div className="flex gap-4 flex-col">
        {feed.map((post: Post) => (
          <div
            key={post.id}
            onClick={() => {
              handleDelete(post.id);
            }}
            className="cursor-pointer"
          >
            <PostCard post={post} />
          </div>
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
      <br />
      <div className="w-full">
        <GroupForm onCreate={fetchGroups} />
        <br />
        <h1 className="font-bold">Groups</h1>
        <br />
        <div className="flex gap-4 flex-col">
          {groupFeed.map((group: Group) => (
            <div
              key={group.id}
              onClick={() => {
                handleDeleteGroup(group.id);
              }}
              className="cursor-pointer bg-alt flex flex-row rounded-2xl p-6 items-center gap-12"
              style={{ backgroundImage: `url('${group.bannerImg}')` }}
            >
              <img
                src={group.groupImg}
                alt={`${group.groupName} group-picture`}
                className="w-64 h-64 object-cover rounded-full border-black border-2"
              />
              <h1 className="text-2xl text-black">{group.groupName}</h1>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
