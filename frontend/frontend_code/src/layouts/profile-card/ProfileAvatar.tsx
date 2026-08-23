// ─────────────────────────────────────────────────────────────────────────────
// ProfileAvatar — Circular avatar with initials fallback & presence indicator
// ─────────────────────────────────────────────────────────────────────────────
import type { UserPresenceStatus } from "./types";
import { PRESENCE_CONFIG } from "./types";

interface ProfileAvatarProps {
  fullName: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
  presence?: UserPresenceStatus;
  showPresence?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { wrapper: "w-9 h-9",   text: "text-xs",  dot: "w-2.5 h-2.5 bottom-0 right-0 ring-[2px]" },
  md: { wrapper: "w-11 h-11", text: "text-sm",  dot: "w-3 h-3 bottom-0 right-0 ring-[2.5px]"   },
  lg: { wrapper: "w-16 h-16", text: "text-xl",  dot: "w-4 h-4 bottom-0.5 right-0.5 ring-[3px]"  },
};

export function ProfileAvatar({
  fullName,
  avatarUrl,
  size = "md",
  presence = "available",
  showPresence = false,
  className = "",
}: ProfileAvatarProps) {
  const initials = fullName
    ? fullName.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()
    : "US";

  const sz = SIZE_MAP[size];
  const presenceCfg = PRESENCE_CONFIG[presence];

  return (
    <div className={`relative shrink-0 ${className}`}>
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={fullName}
          className={`${sz.wrapper} rounded-full object-cover ring-2 ring-blue-500/30 ring-offset-1 ring-offset-surface`}
        />
      ) : (
        <div
          className={`${sz.wrapper} rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center font-black shadow-md ${sz.text}`}
          aria-label={`Avatar for ${fullName}`}
        >
          {initials}
        </div>
      )}
      {showPresence && (
        <span
          className={`absolute ${sz.dot} rounded-full ${presenceCfg.dot} ring-surface`}
          aria-label={`Status: ${presenceCfg.label}`}
          title={presenceCfg.label}
        />
      )}
    </div>
  );
}
