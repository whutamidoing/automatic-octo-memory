import { useAuth } from "@clerk/nextjs";
const api = process.env.NEXT_PUBLIC_API_URL!;

export async function getPosts(token: any) {
  console.log("fetching post");
  const res = await fetch(
    "https://probable-guacamole-alpha.vercel.app/api/post",
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch posts /api/post");
  }

  return res.json();
}

export async function getPost(id: string, token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  const res = await fetch(api + `/post/${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("Post not found");
    }
    throw new Error("Failed to fetch post");
  }

  return res.json();
}
export async function getPostsByAuthor(id: string, token: any) {
  const res = await fetch(api + `/post?authorId=${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("Post not found");
    }
    throw new Error("Failed to fetch post");
  }

  return res.json();
}

export async function postPost(
  request: {
    title: string;
    content: string;
    tags: string[];
    images: string[];
    status: string;
    authorId: string;
    groupId?: number;
  },
  token: any,
) {
  try {
    console.log("Posting Post");
    console.log("POST PAYLOAD:", request);

    const res = await fetch(
      "https://probable-guacamole-alpha.vercel.app/api/post",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      },
    );

    const data = await res.json();

    return data;
  } catch (err) {
    console.log("POST POST ERROR:", err);
    throw err;
  }
}

export async function deletePost(id: number, token: any) {
  try {
    console.log("Deleting Post");

    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/post/${id}`,
      {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("DELETE POST ERROR:", err);
    throw err;
  }
}

export async function patchPost(
  request: {
    title?: string;
    content?: string;
    tags?: string[];
    images?: string[];
    status?: string;
    authorId: string;
  },
  id: number,
  token: any,
) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  try {
    if (
      !request.title &&
      !request.content &&
      !request.tags &&
      !request.images &&
      !request.status
    ) {
      throw new Error("bad request");
    }
    console.log("Editing Post");
    console.log("PATCH PAYLOAD:", request);
    const res = await fetch(api + `/post/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(request),
    });
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error("Post not found");
      }
      throw new Error("Failed to fetch post");
    }
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("PATCH POST ERROR:", err);
    throw err;
  }
}

export async function likePost(
  request: { type: string },
  token: any,
  id: number,
) {
  try {
    console.log("Liking Post");
    console.log("LIKE PAYLOAD:", request);

    const res = await fetch(api + `/post/${id}/likes`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(request),
    });

    const data = await res.json();

    return data;
  } catch (err) {
    console.log("Like POST ERROR:", err);
    throw err;
  }
}
