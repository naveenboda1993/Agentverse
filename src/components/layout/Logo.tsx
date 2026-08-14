import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  variant = "dark",
}: {
  className?: string;
  variant?: "dark" | "light";
}) {
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-2.5", className)}
      aria-label="AgentVerse Technologies — Home"
    >
      <span className="relative inline-flex h-9 w-9 overflow-hidden rounded-lg">
        <Image
          src="/logos/agentverse-logo.png"
          alt="AgentVerse Technologies logo"
          width={36}
          height={36}
          className="h-full w-full object-contain"
          priority
        />
      </span>
      <span
        className={cn(
          "font-display text-lg font-bold tracking-tight",
          variant === "light" ? "text-white" : "text-ink"
        )}
      >
        Agent<span className="text-azure">Verse</span>
      </span>
    </Link>
  );
}
