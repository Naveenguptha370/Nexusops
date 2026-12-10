import { cn } from "@/utils/cn";

interface AvatarProps {
  name: string;
  src?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

const sizeMap: Record<NonNullable<AvatarProps["size"]>, string> = {
  xs: "h-6 w-6 text-[10px]",
  sm: "h-7 w-7 text-xs",
  md: "h-8 w-8 text-xs",
  lg: "h-10 w-10 text-sm",
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function Avatar({ name, src, size = "md", className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={cn("rounded-full object-cover border border-border", sizeMap[size], className)}
      />
    );
  }

  return (
    <span
      title={name}
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-lavender-100 text-lavender-700 font-semibold border border-lavender-200 select-none",
        sizeMap[size],
        className
      )}
    >
      {getInitials(name)}
    </span>
  );
}
