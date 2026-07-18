import Link from "next/link";

export default function MessageCard(
  userId: string,
  userName: string,
  userImage: string,
  conversationId: string | undefined,
) {
  return (
    <Link
      href={
        conversationId
          ? `/messages/${userId}?conversationId=${conversationId}`
          : `/messages/${userId}`
      }
      className="flex items-center gap-4 p-4 rounded-2xl transition-all w-full"
      style={{
        background: "var(--bg)",
        border: "1px solid var(--border)",
      }}
      onMouseEnter={(e) =>
        ((e.currentTarget as HTMLElement).style.borderColor =
          "var(--border-strong)")
      }
      onMouseLeave={(e) =>
        ((e.currentTarget as HTMLElement).style.borderColor = "var(--border)")
      }
    >
      <div
        className="w-12 h-12 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 overflow-hidden relative"
        style={{
          background: "var(--primary-subtle)",
          color: "var(--primary)",
        }}
      >
        <span>"GR"</span>
        <img
          src={userImage}
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold" style={{ color: "var(--fg)" }}>
            {userName}
          </p>
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full font-medium"
            style={{
              background: "color-mix(in srgb, var(--primary) 15%, transparent)",
              color: "var(--primary)",
            }}
          >
            Admin
          </span>
        </div>
      </div>
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        className="w-4 h-4 flex-shrink-0"
        style={{ color: "var(--fg-subtle)" }}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="m8.25 4.5 7.5 7.5-7.5 7.5"
        />
      </svg>
    </Link>
  );
}
