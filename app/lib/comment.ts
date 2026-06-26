const BASE = "https://probable-guacamole-alpha.vercel.app";

export async function getPostComments(id: string, token: any) {
  const res = await fetch(`${BASE}/api/comment?postId=${id}`, {
    method: "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  if (res.status === 404) return [];
  if (!res.ok) throw new Error("Failed to fetch comments");
  return res.json();
}

export async function postComment(
  request: { content: string; commenterId: string; postId: number },
  token: any,
) {
  const res = await fetch(`${BASE}/api/comment`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error("Failed to post comment");
  return res.json();
}

export async function getComments(token: any) {
  const res = await fetch(`${BASE}/api/comment`, {
    method: "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to fetch comments");
  return res.json();
}

export async function getComment(id: string, token: any) {
  const res = await fetch(`${BASE}/api/comment/${id}`, {
    method: "GET",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error(res.status === 404 ? "Comment not found" : "Failed to fetch comment");
  return res.json();
}

export async function deleteComment(id: number, token: any) {
  const res = await fetch(`${BASE}/api/comment/${id}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to delete comment");
  return res.json();
}

export async function patchComment(request: { content: string }, id: string, token: any) {
  const res = await fetch(`${BASE}/api/comment/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
    body: JSON.stringify(request),
  });
  if (!res.ok) throw new Error("Failed to update comment");
  return res.json();
}
