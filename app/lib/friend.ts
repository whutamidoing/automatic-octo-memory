export async function getFriends(token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  const res = await fetch(
    "https://probable-guacamole-alpha.vercel.app/api/friend",
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch friends");
  }

  return res.json();
}

export async function getFriend(id: string, token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  console.log("Getting Friend: ", id);
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/friend/${id}`,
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
      throw new Error("Friend not found");
    }
    throw new Error("Failed to fetch friend");
  }

  return res.json();
}
export async function getUsersFriends(token: any) {
  console.log("getting user's friends");
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/friend`,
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
      throw new Error("Friends not found");
    }
    throw new Error("Failed to fetch friends");
  }

  return res.json();
}

export async function getUserFriendRequests(token: any) {
  console.log("getting requests");
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/friend/request`,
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
      throw new Error("Friend request not found");
    }
    throw new Error("Failed to fetch friend request");
  }

  return res.json();
}

export async function sendFriendRequest(
  request: {
    receiverId: string;
    status: "PENDING";
  },
  token: any,
) {
  try {
    console.log("Sending Friend Request");
    console.log("Friend Request PAYLOAD:", request);

    const res = await fetch(
      "https://probable-guacamole-alpha.vercel.app/api/friend",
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
    console.log("FRIEND POST ERROR:", err);
    throw err;
  }
}

export async function acceptFriendRequest(
  request: {
    receiverId: string;
    status: "ACCEPTED";
  },
  id: number,
  token: any,
) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  try {
    if (!request.receiverId) {
      throw new Error("bad request");
    }
    console.log("accepting requests");
    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/friend/${id}`,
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
        throw new Error("Receiver not found");
      }
      throw new Error("Failed to fetch friend");
    }
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("ACCEPT REQUEST ERROR:", err);
    throw err;
  }
}

export async function deleteFriend(id: number, token: any) {
  try {
    console.log("Deleting friend");

    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/friend/${id}`,
      {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      },
    );
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("DELETE FRIEND ERROR:", err);
    throw err;
  }
}
