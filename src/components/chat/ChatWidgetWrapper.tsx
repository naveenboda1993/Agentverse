"use client";

import dynamic from "next/dynamic";

const ChatWidget = dynamic(
  () => import("@/components/chat/ChatWidget").then((m) => m.ChatWidget),
  { ssr: false }
);

/** `whatsapp`: digits-only WhatsApp number from site settings; shows a "Chat on WhatsApp" link. */
export function ChatWidgetWrapper({ whatsapp }: { whatsapp?: string }) {
  return <ChatWidget whatsapp={whatsapp} />;
}
