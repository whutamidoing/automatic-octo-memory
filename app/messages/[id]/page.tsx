"use client";
import { getUser } from "@/app/lib/user";
import User from "@/app/types/user";
import { useAuth } from "@clerk/nextjs";
import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  connectChat,
  onConnectionStatusChange,
  onMessage,
  sendMessage,
} from "@/app/util/websocket";
import {
  getConversation,
  getDirectConversation,
  getMessages,
} from "@/app/lib/conversation";
import Message from "@/app/types/message";
import { measureMemory } from "vm";

export default function ChatRoom() {
  const { userId, getToken } = useAuth();
  const { id } = useParams<{ id: string }>();
  const [participant, setParticipant] = useState<User>();
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState<string>("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "connected" | "disconnected" | "connecting"
  >("connecting");

  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversationId");
  const conversationIdValue =
    conversationIdParam != null ? Number(conversationIdParam) : null;

  useEffect(() => {
    setConversationId(conversationIdValue);
  }, [conversationIdValue]);

  async function fetchOtherUser(id: string) {
    try {
      const token = await getToken();
      const otherUser = await getUser(id, token);
      setParticipant(otherUser);
      setIsLoaded(true);
    } catch (e) {
      console.log(e);
    }
  }

  async function fetchMessages(id: number) {
    try {
      const token = await getToken();
      const messages = await getMessages(id, token);
      setMessages(messages);
    } catch (e) {
      console.log(e);
    }
  }

  useEffect(() => {
    fetchOtherUser(id);
  }, [id]);

  useEffect(() => {
    if (!userId) return;

    connectChat(userId);

    onConnectionStatusChange((connected) => {
      setConnectionStatus(connected ? "connected" : "disconnected");
    });
  }, [userId]);

  useEffect(() => {
    if (!conversationId) return;
    fetchMessages(conversationId);
  }, [conversationId]);

  useEffect(() => {
    console.log("MESSAGE EFFECT RUNNING");

    const unsubscribe = onMessage((data) => {
      console.log("MESSAGE CALLBACK:", data);

      if (data.type !== "message") return;

      const message = data.message;

      setConversationId(message.conversationId);
      setMessages((previous) => [...previous, message]);
    });

    return unsubscribe;
  }, []);

  const handleSendMessage = async (e: React.FormEvent<HTMLFormElement>) => {
    try {
      e.preventDefault();
      if (!newMessage.trim()) {
        throw new Error("Message must not be empty");
      }

      if (connectionStatus === "connected" && userId && participant) {
        const token = await getToken();
        if (token) {
          sendMessage(newMessage, userId, participant.id);
          setNewMessage("");
        } else {
          throw new Error("Failed to get token");
        }
      }
    } catch (e) {
      console.log(e);
    }
  };

  return (
    <div className="flex flex-col min-h-screen items-center justify-center md:ml-60">
      <div className="flex bg-subtle p-4 w-full items-center gap-4">
        {isLoaded ? (
          <>
            <img
              className="w-12 h-12 object-cover rounded-full border-primary border-2"
              src={participant?.profileImg ?? "/images/default.gif"}
              alt=""
            />
            <span className="font-medium">{participant?.userName}</span>
          </>
        ) : (
          <div className="animate-pulse flex gap-4 items-center">
            <div className="w-12 h-12 object-cover rounded-full bg-gray-200"></div>
            <div className="w-24 h-4 rounded-full bg-gray-200"></div>
          </div>
        )}
      </div>
      <div className="bg-background flex-6 w-full h-full">
        {messages.map((message, index) => (
          <div key={index}>
            {message.sender.userName}: {message.content}
          </div>
        ))}
      </div>
      <div className="flex bg-subtle p-4 w-full items-center gap-4">
        <form onSubmit={handleSendMessage} className="">
          <div className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="flex-1 border-0 rounded-lg px-4 py-3 transition-all"
              placeholder="Type your message..."
            />
            <button
              type="submit"
              disabled={connectionStatus !== "connected" && !newMessage}
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                connectionStatus === "connected" && newMessage
                  ? "text-fg hover:bg-primary"
                  : "text-gray-400 cursor-not-allowed"
              }`}
            >
              Send
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
