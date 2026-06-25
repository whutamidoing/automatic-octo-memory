"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import Link from "next/link";
import PageShell from "@/app/components/PageShell";
import Group from "@/app/types/group";
import { getGroups, getUserMemberships, followGroup, createGroup } from "@/app/lib/group";

type Tab = "discover" | "joined";

function GroupCard({ group, isMember, onToggle }: { group: Group; isMember: boolean; onToggle: () => void }) {
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try { await onToggle(); } finally { setLoading(false); }
  }

  return (
    <div className="bg-background border border-muted/20 rounded-2xl overflow-hidden">
      <div className="h-20 bg-gradient-to-r from-primary/20 to-primary/5">
        {group.bannerImg && <img src={group.bannerImg} alt="" className="w-full h-full object-cover" />}
      </div>
      <div className="p-4">
        <div className="flex items-start gap-3 -mt-8 mb-3">
          <div className="w-14 h-14 rounded-xl bg-background border-2 border-background overflow-hidden flex-shrink-0 flex items-center justify-center bg-primary/10 text-primary font-semibold">
            {group.groupImg
              ? <img src={group.groupImg} alt={group.groupName} className="w-full h-full object-cover" />
              : group.groupName.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0 pt-8">
            <div className="flex items-center justify-between gap-2">
              <Link href={`/groups/${group.id}`} className="text-sm font-semibold text-foreground hover:text-primary truncate">
                {group.groupName}
              </Link>
              <button
                onClick={handleToggle}
                disabled={loading}
                className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-opacity disabled:opacity-50 ${
                  isMember
                    ? "border border-muted/20 text-muted hover:bg-muted/10"
                    : "bg-primary text-white hover:opacity-90"
                }`}
              >
                {loading ? "…" : isMember ? "Joined" : "Join"}
              </button>
            </div>
          </div>
        </div>
        {group.description && (
          <p className="text-xs text-muted line-clamp-2 mb-2">{group.description}</p>
        )}
        <div className="flex items-center gap-3 text-xs text-muted">
          <span>{(group.populationCount ?? 0).toLocaleString()} members</span>
          {group.groupThemes?.length > 0 && (
            <div className="flex gap-1 flex-wrap">
              {group.groupThemes.slice(0, 3).map((t) => (
                <span key={t} className="px-1.5 py-0.5 rounded-full bg-primary/10 text-primary">{t}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GroupsPage() {
  const { getToken, userId } = useAuth();
  const [tab, setTab] = useState<Tab>("discover");
  const [allGroups, setAllGroups] = useState<Group[]>([]);
  const [joinedIds, setJoinedIds] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [newGroup, setNewGroup] = useState({ groupName: "", description: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      try {
        const token = await getToken();
        const [all, joined] = await Promise.allSettled([
          getGroups(token),
          getUserMemberships(userId, token),
        ]);
        if (all.status === "fulfilled") setAllGroups(Array.isArray(all.value) ? all.value : []);
        if (joined.status === "fulfilled") {
          const ids = new Set<number>((Array.isArray(joined.value) ? joined.value : []).map((g: Group) => g.id));
          setJoinedIds(ids);
        }
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, [userId]);

  async function handleToggle(group: Group) {
    const token = await getToken();
    if (joinedIds.has(group.id)) {
      setJoinedIds((prev) => { const s = new Set(prev); s.delete(group.id); return s; });
    } else {
      await followGroup({ role: "MEMBER" }, token, group.id);
      setJoinedIds((prev) => new Set([...prev, group.id]));
    }
  }

  async function handleCreate() {
    if (!newGroup.groupName.trim()) return;
    setSaving(true);
    try {
      const token = await getToken();
      const created = await createGroup({ groupName: newGroup.groupName, description: newGroup.description, groupImg: "", bannerImg: "" }, token);
      setAllGroups((prev) => [created, ...prev]);
      setJoinedIds((prev) => new Set([...prev, created.id]));
      setCreating(false);
      setNewGroup({ groupName: "", description: "" });
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  }

  const displayed = (tab === "joined"
    ? allGroups.filter((g) => joinedIds.has(g.id))
    : allGroups
  ).filter((g) => g.groupName.toLowerCase().includes(search.toLowerCase()));

  return (
    <PageShell
      title="Groups"
      actions={
        <button
          onClick={() => setCreating(true)}
          className="text-xs px-3 py-1.5 rounded-lg bg-primary text-white hover:opacity-90 transition-opacity"
        >
          + Create group
        </button>
      }
    >
      {creating && (
        <div className="bg-background border border-muted/20 rounded-2xl p-5 mb-5 flex flex-col gap-3">
          <h3 className="text-sm font-medium text-foreground">New group</h3>
          <input
            value={newGroup.groupName}
            onChange={(e) => setNewGroup((f) => ({ ...f, groupName: e.target.value }))}
            placeholder="Group name"
            className="w-full px-3 py-2 text-sm rounded-lg border border-muted/20 bg-background text-foreground focus:outline-none focus:border-primary"
          />
          <textarea
            value={newGroup.description}
            onChange={(e) => setNewGroup((f) => ({ ...f, description: e.target.value }))}
            placeholder="Description (optional)"
            rows={2}
            className="w-full px-3 py-2 text-sm rounded-lg border border-muted/20 bg-background text-foreground focus:outline-none focus:border-primary resize-none"
          />
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={saving} className="px-4 py-1.5 text-sm font-medium rounded-lg bg-primary text-white hover:opacity-90 disabled:opacity-50 transition-opacity">
              {saving ? "Creating…" : "Create"}
            </button>
            <button onClick={() => setCreating(false)} className="px-4 py-1.5 text-sm rounded-lg border border-muted/20 text-muted hover:bg-muted/10 transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="flex gap-1 mb-4 border-b border-muted/20">
        {(["discover", "joined"] as Tab[]).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors capitalize ${
              tab === t ? "border-primary text-primary" : "border-transparent text-muted hover:text-foreground"
            }`}
          >
            {t === "joined" ? `Joined (${joinedIds.size})` : "Discover"}
          </button>
        ))}
      </div>

      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search groups…"
        className="w-full px-4 py-2.5 text-sm rounded-xl border border-muted/20 bg-background text-foreground focus:outline-none focus:border-primary mb-4"
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4">
          {[...Array(3)].map((_, i) => <div key={i} className="h-40 rounded-2xl bg-muted/10 animate-pulse" />)}
        </div>
      ) : displayed.length === 0 ? (
        <p className="text-sm text-muted text-center py-12">
          {tab === "joined" ? "You haven't joined any groups yet." : "No groups found."}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {displayed.map((group) => (
            <GroupCard key={group.id} group={group} isMember={joinedIds.has(group.id)} onToggle={() => handleToggle(group)} />
          ))}
        </div>
      )}
    </PageShell>
  );
}
