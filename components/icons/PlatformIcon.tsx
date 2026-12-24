import type { ItemKind } from "@/lib/types";
import YouTubeIcon from "@/components/icons/YouTubeIcon";
import TikTokIcon from "@/components/icons/TikTokIcon";
import LinkedInIcon from "@/components/icons/LinkedInIcon";

/** The brand icon for a pipeline kind. */
export default function PlatformIcon({ kind, size = 20 }: { kind: ItemKind; size?: number }) {
  if (kind === "youtube") return <YouTubeIcon size={size} />;
  if (kind === "tiktok") return <TikTokIcon size={size} />;
  return <LinkedInIcon size={size} />;
}
