"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { notifyNewComment } from "@/lib/push";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/session";
import type { CommentEntry, ItemKind } from "@/lib/types";
import { ITEM_PATH, itemLink } from "@/lib/item-kinds";

function toEntry(row: {
  id: string;
  author: string;
  body: string;
  isSystem: boolean;
  createdAt: Date;
}): CommentEntry {
  return {
    id: row.id,
    author: row.author,
    body: row.body,
    isSystem: row.isSystem,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function getComments(kind: ItemKind, itemId: string): Promise<CommentEntry[]> {
  const rows = await prisma.comment.findMany({
    where: itemLink(kind, itemId),
    orderBy: { createdAt: "asc" },
  });
  return rows.map(toEntry);
}

export async function addComment(kind: ItemKind, itemId: string, body: string): Promise<CommentEntry> {
  const user = await getCurrentUser();
  const cleanAuthor = user?.name || "Anonymous";
  const cleanBody = body.trim();
  const row = await prisma.comment.create({
    data: { ...itemLink(kind, itemId), author: cleanAuthor, body: cleanBody },
  });
  revalidatePath(ITEM_PATH[kind]);
  after(() => notifyNewComment({ kind, itemId, author: cleanAuthor, body: cleanBody, authorUserId: user?.uid }));
  return toEntry(row);
}

/** Logs an automatic system entry (e.g. a status change) into the same thread as regular comments. */
export async function addSystemComment(kind: ItemKind, itemId: string, body: string): Promise<void> {
  await prisma.comment.create({
    data: { ...itemLink(kind, itemId), author: "Activity", body, isSystem: true },
  });
}

export async function deleteComment(kind: ItemKind, id: string): Promise<void> {
  await prisma.comment.delete({ where: { id } });
  revalidatePath(ITEM_PATH[kind]);
}
