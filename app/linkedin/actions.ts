"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { Category, LinkedinStatus } from "@/app/generated/prisma/client";
import { LINKEDIN_STAGES, stageLabel } from "@/lib/pipeline";
import { addSystemComment } from "@/app/comments/actions";
import type { PipelineItemInput } from "@/lib/types";

function toData(data: PipelineItemInput) {
  return {
    title: data.title,
    pitch: data.pitch,
    category: data.category as Category,
    status: data.status as LinkedinStatus,
    dueDate: data.dueDate ? new Date(data.dueDate) : null,
    cost: data.cost,
    paid: data.paid,
    editor: data.editor,
    url: data.url,
    notes: data.notes,
  };
}

async function logStatusChange(id: string, from: string, to: string) {
  if (from === to) return;
  await addSystemComment(
    "linkedin",
    id,
    `Status changed: ${stageLabel(LINKEDIN_STAGES, from)} → ${stageLabel(LINKEDIN_STAGES, to)}`
  );
}

export async function createLinkedinPost(data: PipelineItemInput) {
  await prisma.linkedinPost.create({ data: toData(data) });
  revalidatePath("/linkedin");
}

export async function updateLinkedinPost(id: string, data: PipelineItemInput) {
  const existing = await prisma.linkedinPost.findUnique({ where: { id }, select: { status: true } });
  const payload = toData(data);
  await prisma.linkedinPost.update({ where: { id }, data: payload });
  if (existing) await logStatusChange(id, existing.status, payload.status);
  revalidatePath("/linkedin");
}

export async function deleteLinkedinPost(id: string) {
  await prisma.linkedinPost.update({ where: { id }, data: { deletedAt: new Date() } });
  revalidatePath("/linkedin");
  revalidatePath("/trash");
}

export async function duplicateLinkedinPost(id: string) {
  const c = await prisma.linkedinPost.findUnique({ where: { id } });
  if (!c) return;
  await prisma.linkedinPost.create({
    data: {
      title: `${c.title} (copy)`,
      pitch: c.pitch,
      category: c.category,
      status: LinkedinStatus.IDEA,
      cost: c.cost,
      editor: c.editor,
      notes: c.notes,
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
export async function updateLinkedinCategory(id: string, category: string) {
  await prisma.linkedinPost.update({ where: { id }, data: { category: category as Category } });
  revalidatePath("/linkedin");
}

export async function updateLinkedinStatus(id: string, status: string) {
  const existing = await prisma.linkedinPost.findUnique({ where: { id }, select: { status: true } });
  await prisma.linkedinPost.update({ where: { id }, data: { status: status as LinkedinStatus } });
  if (existing) await logStatusChange(id, existing.status, status);
  revalidatePath("/linkedin");
}
