"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ITEM_PATH } from "@/lib/item-kinds";
import type { ItemKind } from "@/lib/types";

export type TrashKind = ItemKind;

export async function restoreItem(kind: TrashKind, id: string) {
  const args = { where: { id }, data: { deletedAt: null } };
  if (kind === "youtube") await prisma.youtubeVideo.update(args);
  else if (kind === "tiktok") await prisma.tiktokClip.update(args);
  else await prisma.linkedinPost.update(args);
  revalidatePath("/trash");
  revalidatePath(ITEM_PATH[kind]);
}

export async function purgeItem(kind: TrashKind, id: string) {
  if (kind === "youtube") await prisma.youtubeVideo.delete({ where: { id } });
  else if (kind === "tiktok") await prisma.tiktokClip.delete({ where: { id } });
  else await prisma.linkedinPost.delete({ where: { id } });
  revalidatePath("/trash");
}
