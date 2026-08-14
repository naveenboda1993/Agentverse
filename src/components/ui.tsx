import Link from "next/link";
import { cn } from "@/lib/utils";

export function Container({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("container-x", className)}>{children}</div>;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  dark = false,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-10 max-w-2xl lg:mb-14",
        align === "center" ? "mx-auto text-center" : "text-left",
        className
      )}
    >
      {eyebrow && (
        <p
          className={cn(
            "mb-4 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-widest",
            dark ? "border-white/20 text-azure" : "border-line bg-mist text-deep"
          )}
        >
          {eyebrow}
        </p>
      )}
      <h2
        className={cn(
          "text-3xl font-bold leading-tight sm:text-4xl",
          dark ? "text-white" : "text-ink"
        )}
      >
        {title}
      </h2>
      {description && (
        <p
          className={cn(
            "mt-4 text-base leading-relaxed sm:text-lg",
            dark ? "text-white/70" : "text-muted"
          )}
        >
          {description}
        </p>
      )}
    </div>
  );
}

export function Button({
  href,
  variant = "primary",
  children,
  className,
}: {
  href: string;
  variant?: "primary" | "accent" | "outline" | "dark" | "ghost-dark";
  children: React.ReactNode;
  className?: string;
}) {
  const styles: Record<string, string> = {
    primary: "btn-primary",
    accent: "btn-accent",
    outline: "btn-outline",
    dark: "btn-dark",
    "ghost-dark": "btn-ghost-dark",
  };
  return (
    <Link href={href} className={cn(styles[variant], className)}>
      {children}
    </Link>
  );
}
