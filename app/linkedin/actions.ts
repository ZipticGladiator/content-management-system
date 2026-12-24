"use server";

import { revalidatePath } from "next/cache";
import { LinkedinStatus } from "@/app/generated/prisma/client";
import { scopedPrisma } from "@/lib/org";
import { LINKEDIN_STAGES, stageLabel } from "@/lib/pipeline";
import { addSystemComment } from "@/app/comments/actions";
import type { PipelineItemInput } from "@/lib/types";

// See app/youtube/actions.ts for why every export here takes `orgId` first.

function toData(data: PipelineItemInput) {
  return {
    title: data.title,
    pitch: data.pitch,
    category: data.category,
    status: data.status as LinkedinStatus,
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    cost: data.cost,
    paid: data.paid,
    editor: data.editor,
    url: data.url,
    notes: data.notes,
  };
}

async function logStatusChange(orgId: string, id: string, from: string, to: string) {
  if (from === to) return;
  await addSystemComment(
    orgId,
    "linkedin",
    id,
    `Status changed: ${stageLabel(LINKEDIN_STAGES, from)} → ${stageLabel(LINKEDIN_STAGES, to)}`
  );
}

export async function createLinkedinPost(orgId: string, data: PipelineItemInput) {
  const db = scopedPrisma(orgId);
  await db.linkedinPost.create({ data: { ...toData(data), orgId } });
  revalidatePath("/linkedin");
}

export async function updateLinkedinPost(orgId: string, id: string, data: PipelineItemInput) {
  const db = scopedPrisma(orgId);
  const existing = await db.linkedinPost.findUnique({ where: { id }, select: { status: true } });
  const payload = toData(data);
  await db.linkedinPost.update({ where: { id }, data: payload });
  if (existing) await logStatusChange(orgId, id, existing.status, payload.status);
  revalidatePath("/linkedin");
}

export async function deleteLinkedinPost(orgId: string, id: string) {
  const db = scopedPrisma(orgId);
  await db.linkedinPost.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/linkedin");
  revalidatePath("/trash");
}

export async function duplicateLinkedinPost(orgId: string, id: string) {
  const db = scopedPrisma(orgId);
  const c = await db.linkedinPost.findUnique({ where: { id } });
  if (!c) return;
  await db.linkedinPost.create({
    data: {
      title: `${c.title} (copy)`,
      pitch: c.pitch,
      category: c.category,
      status: LinkedinStatus.IDEA,
      cost: c.cost,
      editor: c.editor,
      notes: c.notes,
      orgId,
    },
  });
  revalidatePath("/linkedin");
}

/**
 * Narrow, category-only update for the board's bulk-recategorize action.
 * Deliberately doesn't go through updateLinkedinPost, which rebuilds the
 * whole record from a client-side snapshot — if that snapshot is stale
 * (e.g. a status change made moments earlier hasn't round-tripped yet),
 * a bulk category update would silently revert it.
 */
export async function updateLinkedinCategory(orgId: string, id: string, category: string) {
  const db = scopedPrisma(orgId);
  await db.linkedinPost.update({ where: { id }, data: { category } });
  revalidatePath("/linkedin");
}

export async function updateLinkedinStatus(orgId: string, id: string, status: string) {
  const db = scopedPrisma(orgId);
  const existing = await db.linkedinPost.findUnique({ where: { id }, select: { status: true } });
  await db.linkedinPost.update({ where: { id }, data: { status: status as LinkedinStatus } });
  if (existing) await logStatusChange(orgId, id, existing.status, status);
  revalidatePath("/linkedin");
}
