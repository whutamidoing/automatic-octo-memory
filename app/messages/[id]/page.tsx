"use client";
<<<<<<< HEAD
=======
import { getUser } from "@/app/lib/user";
import User from "@/app/types/user";
import { useAuth } from "@clerk/nextjs";
import { useParams, useSearchParams, useRouter } from "next/navigation";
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
import { Message } from "@/app/types/conversation";
import Link from "next/link";
>>>>>>> 4f473cdaf4d09acdd90c62291e141942b62efc9d

import { useParams, useSearchParams } from "next/navigation";
import MessagesShell from "@/app/components/messages/MessagesShell";

export default function ConversationPage() {
  const { id } = useParams<{ id: string }>();
<<<<<<< HEAD
  const searchParams = useSearchParams();
  const conversationId = searchParams.get("conversationId") ?? undefined;

  return (
    <MessagesShell
      activeOtherUserId={id}
      initialConversationId={conversationId}
    />
=======
  const [participant, setParticipant] = useState<User>();
  const [isLoaded, setIsLoaded] = useState<boolean>(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState<string>("");
  const [conversationId, setConversationId] = useState<number | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<
    "connected" | "disconnected" | "connecting"
  >("connecting");
  const [existingConversation, setExistingConversation] = useState<any | null>(
    null,
  );
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  const searchParams = useSearchParams();
  const conversationIdParam = searchParams.get("conversationId");
  const conversationIdValue =
    conversationIdParam != null ? Number(conversationIdParam) : null;

  useEffect(() => {
    if (conversationIdValue) {
      setConversationId(conversationIdValue);
    } else if (existingConversation) {
      setConversationId(existingConversation.id);

      router.replace(
        `/messages/${id}?conversationId=${existingConversation.id}`,
      );
    }
  }, [conversationIdValue, existingConversation]);

  useEffect(() => {
    if (!id && !conversationIdValue) {
      console.log("Not a valid url");
      return;
    }
    (async () => {
      try {
        const conv = await getConversation(id);
        if (!conv) {
          console.log("No conversation or user not authorized");
          return;
        }
        if (conv) setExistingConversation(conv);
      } catch (e) {
        console.error(e);
      }
    })();
  }, [id]);
  useEffect(() => {
    if (!existingConversation) return;
    if (
      existingConversation.participants.find(
        (user: any) => user.participantId === userId,
      )
    ) {
      setIsAuthorized(true);
    }
  }, [existingConversation]);

  async function getConversation(id: string) {
    const token = await getToken();
    const conversation = await getDirectConversation(id, token);
    if (!conversation) return null;
    return conversation;
  }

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

  const messagesRef = useState<HTMLDivElement | null>(null);
  const setMessagesRef = (el: HTMLDivElement | null) => messagesRefSetter(el);
  const [messagesRefEl, messagesRefSetter] = useState<HTMLDivElement | null>(
    null,
  );

  useEffect(() => {
    if (!conversationId) return;
    fetchMessages(conversationId);
  }, [conversationId]);

  const scrollToBottom = () => {
    try {
      const el = messagesRefEl;
      if (el) {
        el.scrollTop = el.scrollHeight;
      } else {
        window.scrollTo(0, document.body.scrollHeight);
      }
    } catch (e) {
      console.warn(e);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const unsubscribe = onMessage((data) => {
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

  return (isLoaded && isAuthorized) || (!conversationIdValue && isLoaded) ? (
    <div className="flex flex-col min-h-screen items-center md:ml-60">
      <Link
        href={`/user/${id}`}
        className="flex bg-subtle p-4 w-full items-center gap-4 fixed top-0 md:ml-60"
      >
        <img
          className="w-12 h-12 object-cover rounded-full border-primary border-2"
          src={participant?.profileImg ?? "/images/default.gif"}
          alt=""
        />
        <span className="font-medium">{participant?.userName}</span>
      </Link>
      <div className="bg-background flex flex-col w-full h-full pt-24 pb-24 p-4 gap-4">
        {messages.map((message, index) => (
          <div
            key={index}
            className={`${message.senderId === userId ? "items-end" : "items-start"} flex flex-col gap-2`}
          >
            <span className="text-xs text-muted">
              {message.sender.userName}
            </span>
            <div
              className={`${message.senderId === userId ? "flex-row-reverse" : ""} flex gap-2 items-end`}
            >
              <Link href={`/user/${message.senderId}`}>
                <img
                  className="w-8 h-8 object-cover rounded-full"
                  src={message.sender.profileImg ?? "/images/default.gif"}
                  alt=""
                />
              </Link>
              <div className="px-4 py-2 rounded-4xl bg-primary max-w-lg">
                {message.content}
              </div>
            </div>
            <span className="text-xs text-muted">
              {new Date(message.createdAt).toLocaleDateString("en-US")}
            </span>
          </div>
        ))}
      </div>
      <div className="flex bg-subtle p-4 w-full gap-4 fixed bottom-0 md:ml-60">
        <form onSubmit={handleSendMessage} className="">
          <div className="flex gap-3">
            <input
              type="text"
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              className="border rounded-full w-full border-fg px-4 py-2 transition-all"
              placeholder="Type your message..."
            />
            <button
              type="submit"
              disabled={connectionStatus !== "connected" && !newMessage}
              className={`px-4 py-2 rounded-lg font-medium transition-all ${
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
  ) : !isLoaded ? (
    <div className="flex flex-col min-h-screen items-center md:ml-60 animate-pulse">
      <div className="flex bg-subtle p-4 w-full items-center gap-4 fixed top-0 md:ml-60">
        <div className="w-12 h-12 object-cover rounded-full bg-muted" />
        <div className="w-24 h-4 bg-muted rounded-full" />
      </div>
    </div>
  ) : (
    <div className="flex flex-col min-h-screen items-center justify-center md:ml-60">
      <span>You are not authorized to view this content.</span>
    </div>
>>>>>>> 4f473cdaf4d09acdd90c62291e141942b62efc9d
  );
}
