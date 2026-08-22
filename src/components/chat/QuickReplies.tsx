"use client";

type Props = {
  onSend: (message: string) => void;
};

const SUGGESTIONS = [
  "What services do you offer?",
  "How can AI help my business?",
  "Tell me about AI Agents",
  "Schedule a consultation",
];

export function QuickReplies({ onSend }: Props) {
  return (
    <div className="flex flex-wrap gap-2 px-4 pb-2">
      {SUGGESTIONS.map((s) => (
        <button
          key={s}
          onClick={() => onSend(s)}
          className="rounded-full border border-deep/20 bg-deep/5 px-3 py-1.5 text-xs font-medium text-deep transition-colors hover:bg-deep hover:text-white"
        >
          {s}
        </button>
      ))}
    </div>
  );
}
