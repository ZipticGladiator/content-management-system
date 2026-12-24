import "server-only";
import { scopedPrisma } from "@/lib/org";
import { kindOfRow } from "@/lib/item-kinds";
import type { ItemKind } from "@/lib/types";

export type NotificationEntry = {
  id: string;
  kind: ItemKind;
  itemId: string;
  itemTitle: string;
  type: "overdue" | "comment";
  message: string;
  at: string;
};

const RECENT_HOURS = 48;

export async function getNotifications(orgId: string): Promise<NotificationEntry[]> {
  const db = scopedPrisma(orgId);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const since = new Date(Date.now() - RECENT_HOURS * 3600 * 1000);

  const [overdueVideos, overdueClips, overduePosts, recentComments] = await Promise.all([
    db.youtubeVideo.findMany({
      where: { deletedAt: null, dueDate: { lt: today }, status: { not: "PUBLISHED" } },
      select: { id: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    db.tiktokClip.findMany({
      where: { deletedAt: null, dueDate: { lt: today }, status: { not: "POSTED" } },
      select: { id: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    db.linkedinPost.findMany({
      where: { deletedAt: null, dueDate: { lt: today }, status: { not: "POSTED" } },
      select: { id: true, title: true, dueDate: true },
      orderBy: { dueDate: "asc" },
    }),
    db.comment.findMany({
      where: {
        isSystem: false,
        createdAt: { gte: since },
        OR: [
          { youtubeVideoId: { not: null }, youtubeVideo: { deletedAt: null } },
          { tiktokClipId: { not: null }, tiktokClip: { deletedAt: null } },
          { linkedinPostId: { not: null }, linkedinPost: { deletedAt: null } },
        ],
      },
      select: {
        id: true,
        author: true,
        body: true,
        createdAt: true,
        youtubeVideoId: true,
        tiktokClipId: true,
        linkedinPostId: true,
        youtubeVideo: { select: { title: true } },
        tiktokClip: { select: { title: true } },
        linkedinPost: { select: { title: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const entries: NotificationEntry[] = [];

  for (const v of overdueVideos) {
    entries.push({
      id: `overdue-yt-${v.id}`,
      kind: "youtube",
      itemId: v.id,
      itemTitle: v.title,
      type: "overdue",
      message: `Overdue since ${v.dueDate!.toISOString().slice(0, 10)}`,
      at: v.dueDate!.toISOString(),
    });
  }
  for (const c of overdueClips) {
    entries.push({
      id: `overdue-tt-${c.id}`,
      kind: "tiktok",
      itemId: c.id,
      itemTitle: c.title,
      type: "overdue",
      message: `Overdue since ${c.dueDate!.toISOString().slice(0, 10)}`,
      at: c.dueDate!.toISOString(),
    });
  }
  for (const p of overduePosts) {
    entries.push({
      id: `overdue-li-${p.id}`,
      kind: "linkedin",
      itemId: p.id,
      itemTitle: p.title,
      type: "overdue",
      message: `Overdue since ${p.dueDate!.toISOString().slice(0, 10)}`,
      at: p.dueDate!.toISOString(),
    });
  }
  for (const c of recentComments) {
    const kind = kindOfRow(c) ?? "youtube";
    const itemTitle = c.youtubeVideo?.title ?? c.tiktokClip?.title ?? c.linkedinPost?.title ?? "Untitled";
    const itemId = c.youtubeVideoId ?? c.tiktokClipId ?? c.linkedinPostId ?? "";
    entries.push({
      id: `comment-${c.id}`,
      kind,
      itemId,
      itemTitle,
      type: "comment",
      message: `${c.author}: ${c.body}`,
      at: c.createdAt.toISOString(),
    });
  }

  entries.sort((a, b) => (a.at < b.at ? 1 : -1));
  return entries;
}
