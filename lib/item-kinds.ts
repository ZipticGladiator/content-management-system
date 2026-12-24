import type { ItemKind } from "@/lib/types";

// One place that knows how each pipeline kind maps onto the schema, so call
// sites look things up here instead of chaining `kind === "youtube" ? … : …`.

export const ITEM_KINDS = ["youtube", "tiktok", "linkedin"] as const satisfies readonly ItemKind[];

export function isItemKind(value: unknown): value is ItemKind {
  return typeof value === "string" && (ITEM_KINDS as readonly string[]).includes(value);
}

/** The foreign-key field on Script, Comment, Attachment and Asset that points at an item of this kind. */
export const ITEM_FK = {
  youtube: "youtubeVideoId",
  tiktok: "tiktokClipId",
  linkedin: "linkedinPostId",
} as const satisfies Record<ItemKind, string>;

/** The relation field on Script, Comment, Attachment and Asset for an item of this kind. */
export const ITEM_RELATION = {
  youtube: "youtubeVideo",
  tiktok: "tiktokClip",
  linkedin: "linkedinPost",
} as const satisfies Record<ItemKind, string>;

/** `{ youtubeVideoId: id }` etc. — the where/data fragment linking a row to one item. */
export function itemLink(kind: ItemKind, itemId: string) {
  return { [ITEM_FK[kind]]: itemId } as { youtubeVideoId?: string; tiktokClipId?: string; linkedinPostId?: string };
}

/** Which kind a Script/Comment/Attachment/Asset row belongs to, from its foreign keys. */
export function kindOfRow(row: { youtubeVideoId?: string | null; tiktokClipId?: string | null; linkedinPostId?: string | null }): ItemKind | null {
  if (row.youtubeVideoId) return "youtube";
  if (row.tiktokClipId) return "tiktok";
  if (row.linkedinPostId) return "linkedin";
  return null;
}

export const ITEM_PATH = {
  youtube: "/youtube",
  tiktok: "/tiktok",
  linkedin: "/linkedin",
} as const satisfies Record<ItemKind, string>;

export const ITEM_PLATFORM_LABEL = {
  youtube: "YouTube",
  tiktok: "TikTok",
  linkedin: "LinkedIn",
} as const satisfies Record<ItemKind, string>;

export type PlatformLabel = (typeof ITEM_PLATFORM_LABEL)[ItemKind];

/** Brand colour per kind, as used on the calendar. */
export const ITEM_COLOR = {
  youtube: "#FF0000",
  tiktok: "#25F4EE",
  linkedin: "#0A66C2",
} as const satisfies Record<ItemKind, string>;
