import Post from "@/app/types/post";

export default function PostCard({ post }: { post: Post }) {
  return (
    <div className="flex flex-col max-w-md rounded-4xl overflow-hidden shadow-lg p-4 bg-themed gap-4">
      <h1 className="text-2xl font-bold">{post.title}</h1>
      <p className="mt-2 text-muted">{post.content}</p>
      {post.images.map((image, key) => (
        <img
          key={key}
          src={image}
          alt={`Draft ${key}`}
          className="w-64 h-64 object-cover rounded-2xl"
        />
      ))}
    </div>
  );
}
