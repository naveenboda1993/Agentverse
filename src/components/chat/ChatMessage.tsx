"use client";

export type ChatMessageType = {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
};

export function TypingIndicator() {
  return (
    <div className="flex items-start gap-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-deep text-[10px] font-bold text-white">
        AV
      </div>
      <div className="chat-bubble-bot flex items-center gap-1 px-4 py-3">
        <span className="chat-dot" />
        <span className="chat-dot" />
        <span className="chat-dot" />
      </div>
    </div>
  );
}

export function ChatMessage({ role, content }: ChatMessageType) {
  const isUser = role === "user";

  return (
    <div className={`flex items-end gap-2.5 ${isUser ? "justify-end" : ""}`}>
      {!isUser && (
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-deep text-[10px] font-bold text-white">
          AV
        </div>
      )}
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
          isUser
            ? "chat-bubble-user bg-deep text-white rounded-br-sm"
            : "chat-bubble-bot bg-white text-ink border border-line rounded-bl-sm"
        }`}
      >
        {content.split("\n").map((line, i) => (
          <span key={i}>
            {line}
            {i < content.split("\n").length - 1 && <br />}
          </span>
        ))}
      </div>
    </div>
  );
}
