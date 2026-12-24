"use server";

import { revalidatePath } from "next/cache";
import { scopedPrisma } from "@/lib/org";
import { ITEM_PATH } from "@/lib/item-kinds";
import type { ItemKind } from "@/lib/types";

export type TrashKind = ItemKind;

export async function restoreItem(orgId: string, kind: TrashKind, id: string) {
  const db = scopedPrisma(orgId);
  const args = { where: { id }, data: { deletedAt: null } };
  if (kind === "youtube") await db.youtubeVideo.update(args);
  else if (kind === "tiktok") await db.tiktokClip.update(args);
  else await db.linkedinPost.update(args);
  revalidatePath("/trash");
  revalidatePath(ITEM_PATH[kind]);
}

export async function purgeItem(orgId: string, kind: TrashKind, id: string) {
  const db = scopedPrisma(orgId);
  if (kind === "youtube") await db.youtubeVideo.delete({ where: { id } });
  else if (kind === "tiktok") await db.tiktokClip.delete({ where: { id } });
  else await db.linkedinPost.delete({ where: { id } });
  revalidatePath("/trash");
}
