import Post from "@/app/types/post";

export default function PostCard({ post }: { post: Post }) {
  return (
    <div className="max-w-md rounded-4xl overflow-hidden shadow-lg p-6 bg-white dark:bg-gray-800">
      <h1 className="text-2xl font-bold">{post.title}</h1>
      <p className="mt-2 text-gray-600">{post.content}</p>
    </div>
  );
}
