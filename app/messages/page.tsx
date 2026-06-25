"use client";
import PageShell from "@/app/components/PageShell";

export default function MessagesPage() {
  return (
    <PageShell title="Messages">
      <div
        className="rounded-2xl flex flex-col items-center justify-center py-24 px-8 text-center"
        style={{ background: "var(--bg-subtle)", border: "1px solid var(--border)" }}
      >
        {/* Icon */}
        <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center mb-5"
          style={{ background: "color-mix(in srgb, var(--primary) 12%, transparent)" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.5}
            stroke="var(--primary)"
            className="w-8 h-8"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 0 1 .778-.332 48.294 48.294 0 0 0 5.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
            />
          </svg>
        </div>

        <h2 className="text-lg font-semibold mb-2" style={{ color: "var(--fg)" }}>
          Messages coming soon
        </h2>
        <p className="text-sm max-w-xs leading-relaxed" style={{ color: "var(--fg-muted)" }}>
          Direct messaging is under development. You'll be able to chat privately with your friends here.
        </p>

        {/* Fake conversation previews for visual structure */}
        <div className="w-full max-w-sm mt-8 flex flex-col gap-2 opacity-40 pointer-events-none select-none">
          {[
            { name: "mrose", msg: "Hey! Did you see the new post about…", time: "2m" },
            { name: "jkim", msg: "Sounds good, let's meet up later", time: "1h" },
            { name: "alex_l", msg: "Thanks for accepting my request!", time: "3h" },
          ].map((item) => (
            <div
              key={item.name}
              className="flex items-center gap-3 p-3 rounded-xl text-left"
              style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
            >
              <div
                className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-medium flex-shrink-0"
                style={{
                  background: "color-mix(in srgb, var(--primary) 15%, transparent)",
                  color: "var(--primary)",
                }}
              >
                {item.name.slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium" style={{ color: "var(--fg)" }}>
                    {item.name}
                  </span>
                  <span className="text-xs" style={{ color: "var(--fg-muted)" }}>
                    {item.time}
                  </span>
                </div>
                <p className="text-xs truncate" style={{ color: "var(--fg-muted)" }}>
                  {item.msg}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
