const api = process.env.EXPO_PUBLIC_API_URL!;

export type PatchGroupRequest = {
  groupName?: string;
  description?: string;
  groupImg?: string;
  bannerImg?: string;
  groupThemes?: string[];
};

export async function getGroups(token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  console.log("getting groups");
  const res = await fetch(
    "https://probable-guacamole-alpha.vercel.app/api/group",
    {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  if (!res.ok) {
    throw new Error("Failed to fetch groups");
  }

  return res.json();
}

export async function getGroup(id: string, token: any) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  console.log("Getting Group: ", id);
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/group/${id}`,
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
      throw new Error("Group not found");
    }
    throw new Error("Failed to fetch group");
  }

  return res.json();
}
export async function getUserMemberships(id: string, token: any) {
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/group/?memberId=${id}`,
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
      throw new Error("Group not found");
    }
    throw new Error("Failed to fetch group");
  }

  return res.json();
}

export async function createGroup(
  request: {
    groupName: string;
    description: string;
    groupImg: string;
    bannerImg: string;
  },
  token: any,
) {
  try {
    console.log("Creating Group");
    console.log("GROUP PAYLOAD:", request);

    const res = await fetch(
      "https://probable-guacamole-alpha.vercel.app/api/group",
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
    console.log("GROUP POST ERROR:", err);
    throw err;
  }
}

export async function patchGroup(
  request: {
    groupName?: string;
    description?: string;
    groupImg?: string;
    bannerImg?: string;
    groupThemes?: string[];
  },
  id: number,
  token: any,
) {
  // if (api === undefined) {
  //   throw new Error("API URL is not defined");
  // }
  try {
    if (
      !request.groupName &&
      !request.description &&
      !request.groupImg &&
      !request.bannerImg &&
      !request.groupThemes
    ) {
      throw new Error("bad request");
    }
    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/group/${id}`,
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
        throw new Error("Group not found");
      }
      throw new Error("Failed to fetch group");
    }
    const data = await res.json();

    return data;
  } catch (err) {
    console.log("GROUP PATCH ERROR:", err);
    throw err;
  }
}

export async function followGroup(
  request: { role: string },
  token: any,
  id: number,
) {
  try {
    console.log("FOLLOW PAYLOAD:", request);

    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/group/${id}/member`,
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
    console.log("FOLLOW GROUP ERROR:", err);
    throw err;
  }
}

export async function getGroupPosts(id: string, token: any) {
  const res = await fetch(
    `https://probable-guacamole-alpha.vercel.app/api/post?groupId=${id}`,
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
      throw new Error("Posts not found");
    }
    throw new Error("Failed to fetch group post");
  }

  return res.json();
}

export async function deleteGroup(id: number, token: any) {
  try {
    console.log("Deleting Group");

    const res = await fetch(
      `https://probable-guacamole-alpha.vercel.app/api/group/${id}`,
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
    console.log("DELETE GROUP ERROR:", err);
    throw err;
  }
}
