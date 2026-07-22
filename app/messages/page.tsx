"use client";

import MessagesShell from "@/app/components/messages/MessagesShell";

export default function MessagesPage() {
<<<<<<< HEAD
  return <MessagesShell />;
=======
  const { userId } = useAuth();
  const [friends, setFriends] = useState<Friend[]>();
  const [conversations, setConversations] = useState<any>();
  const [loading, setLoading] = useState(true);

  async function fetchConversations() {
    try {
      if (!userId) {
        return;
      }
      const token = await getToken();
      const conversationsData = await getUserConversations(userId, token);

      if (!conversationsData) {
        setLoading(false);
        throw new Error("getConversations err");
      }
      console.log("conversations: ", conversationsData);
      setConversations(conversationsData);
      setLoading(false);
    } catch (e) {
      console.log(e);
    }
  }

  useEffect(() => {
    fetchConversations();
  }, [userId]);

  return (
    <PageShell title="Messages">
      <div className="flex flex-col items-center justify-center">
        {loading ? (
          <div className="flex flex-col gap-3 w-full">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="h-20 rounded-2xl animate-pulse"
                style={{ background: "var(--bg-subtle)" }}
              />
            ))}
          </div>
        ) : conversations.length > 0 ? (
          conversations.map((conversation: any) => {
            const otherUser = conversation.participants.find(
              (participant: any) => participant.participantId !== userId,
            );
            return (
              <div key={conversation.id} className="w-full">
                {MessageCard(
                  otherUser?.participantId,
                  otherUser?.participant.userName,
                  otherUser?.participant.profileImg,
                  conversation.id,
                )}
              </div>
            );
          })
        ) : (
          "You have no messages."
        )}
      </div>
    </PageShell>
  );
>>>>>>> 4f473cdaf4d09acdd90c62291e141942b62efc9d
}
