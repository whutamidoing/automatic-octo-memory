const api = process.env.EXPO_PUBLIC_API_URL!;

export async function getComments(token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/comment`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch comments");
  }

  return res.json();
}

export async function getComment(id: string, token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/comment/${id}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("Comment not found");
    }
    throw new Error("Failed to fetch comment");
  }

  return res.json();
}

export async function postComment(
  request: {
    content: string;
    commenterId: string;
    postId: number;
  },
  token: any,
) {
  try {
    console.log("Posting Comment");
    console.log("POST PAYLOAD:", request);

    const res = await fetch(
      "https://probable-guacamole-alpha.vercel.app/api/comment",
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
    console.log("POST COMMENT ERROR:", err);
    throw err;
  }
}

export async function getPostComments(id: string, token: any) {
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/comment?postId=${id}`,
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    if (res.status === 404) {
      throw new Error("Comment not found");
    }
    throw new Error("Failed to fetch comment");
  }

  return res.json();
}

export async function deleteComment(id: number, token: any) {
  try {
    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/post/${id}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error("Comment not found");
      }
      throw new Error("Failed to fetch comment");
    }
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("DELETE COMMENT ERROR:", err);
    throw err;
  }
}

export async function patchComment(
  request: {
    content: string;
  },
  id: string,
  token: any,
) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  try {
    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/post/${id}`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(request),
      },
    );
    if (!res.ok) {
      if (res.status === 404) {
        throw new Error("Comment not found");
      }
      throw new Error("Failed to fetch comment");
    }
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("PATCH COMMENT ERROR:", err);
    throw err;
  }
}
