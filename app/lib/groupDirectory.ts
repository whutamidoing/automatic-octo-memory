import { getGroups } from "@/app/lib/group";

// Module-level cache so every PostCard on the page shares one fetch of the
// group list instead of each post card re-fetching it.
let cachedMap: Map<number, string> | null = null;
let inflight: Promise<Map<number, string>> | null = null;

export async function loadGroupDirectory(
  token?: string | null,
): Promise<Map<number, string>> {
  if (cachedMap) return cachedMap;
  if (!inflight) {
    inflight = getGroups(token)
      .then((raw: any) => {
        const map = new Map<number, string>();
        (Array.isArray(raw) ? raw : []).forEach((g: any) => {
          if (g?.id != null && g?.groupName) map.set(g.id, g.groupName);
        });
        cachedMap = map;
        return map;
      })
      .catch(() => new Map<number, string>());
  }
  return inflight;
}
