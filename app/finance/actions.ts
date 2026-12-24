"use server";

import { revalidatePath } from "next/cache";
import { scopedPrisma } from "@/lib/org";
import type { ItemKind } from "@/lib/types";

export type EditorInput = {
  name: string;
  email: string;
  rate: number;
  rateUnit: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  branchCode: string;
  notes: string;
};

export async function createEditor(orgId: string, data: EditorInput) {
  const db = scopedPrisma(orgId);
  await db.editor.create({ data: { ...data, orgId } });
  revalidatePath("/finance");
}

export async function updateEditor(orgId: string, id: string, data: EditorInput) {
  const db = scopedPrisma(orgId);
  await db.editor.update({ where: { id }, data });
  revalidatePath("/finance");
}

export async function deleteEditor(orgId: string, id: string) {
  const db = scopedPrisma(orgId);
  await db.editor.delete({ where: { id } });
  revalidatePath("/finance");
}

export async function markItemsPaid(orgId: string, items: { id: string; kind: ItemKind }[]) {
  const db = scopedPrisma(orgId);
  // Sequential on purpose: concurrent calls to the same bound server action
  // reference (via Promise.all) were observed to silently drop all but one.
  for (const item of items) {
    const args = { where: { id: item.id }, data: { paid: true } };
    if (item.kind === "youtube") await db.youtubeVideo.update(args);
    else if (item.kind === "tiktok") await db.tiktokClip.update(args);
    else await db.linkedinPost.update(args);
  }
  revalidatePath("/finance");
  revalidatePath("/youtube");
  revalidatePath("/tiktok");
  revalidatePath("/linkedin");
}
