import "server-only";
import { scopedPrisma } from "@/lib/org";
import { ITEM_FK } from "@/lib/item-kinds";
import type { ItemKind } from "@/lib/types";

const DAY_MS = 86400000;

/**
 * The DB has no dedicated "published at" timestamp — updatedAt changes on
 * any edit, not just the publish transition. The activity log's auto-logged
 * "Status changed: X → Published/Posted" comments give an accurate publish
 * moment instead, so analytics reads those rather than trusting updatedAt.
 */
async function derivePublishDates(db: ReturnType<typeof scopedPrisma>, kind: ItemKind): Promise<Map<string, Date>> {
  const marker = kind === "youtube" ? "→ Published" : "→ Posted";
  const idField = ITEM_FK[kind];
  const comments = await db.comment.findMany({
    where: { isSystem: true, body: { endsWith: marker }, [idField]: { not: null } },
    select: { youtubeVideoId: true, tiktokClipId: true, linkedinPostId: true, createdAt: true },
    orderBy: { createdAt: "desc" },
  });
  const map = new Map<string, Date>();
  for (const c of comments) {
    const id = c[idField];
    if (id && !map.has(id)) map.set(id, c.createdAt); // desc order: first hit is the most recent
  }
  return map;
}

export type WeekBucket = { weekStart: string; youtube: number; tiktok: number; linkedin: number };
export type CategoryMix = { category: string; count: number };

export type AnalyticsSummary = {
  publishedLast30Days: number;
  videosPerWeek: number;
  avgIdeaToPublishedDays: number | null;
  cycleTimeSampleSize: number;
  avgSpendPerVideo: number;
  subsGained30d: number | null;
  followersGained30d: number | null;
  linkedinFollowersGained30d: number | null;
  inPipeline: number;
  completionRatePct: number | null;
  weeklyOutput: WeekBucket[];
  categoryMix: CategoryMix[];
};

function isoWeekStart(date: Date): string {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay() || 7; // Mon=1..Sun=7
  d.setUTCDate(d.getUTCDate() - day + 1);
  return d.toISOString().slice(0, 10);
}

export async function getAnalyticsSummary(orgId: string): Promise<AnalyticsSummary> {
  const db = scopedPrisma(orgId);
  const now = new Date();
  const since30d = new Date(now.getTime() - 30 * DAY_MS);
  const weeks = 12;
  const sinceWeeks = new Date(now.getTime() - weeks * 7 * DAY_MS);

  const [videos, clips, posts, youtubePublish, tiktokPublish, linkedinPublish, youtubeGoal, tiktokGoal, linkedinGoal, categories] =
    await Promise.all([
    db.youtubeVideo.findMany({
      where: { deletedAt: null },
      select: { id: true, status: true, category: true, cost: true, createdAt: true, updatedAt: true },
    }),
    db.tiktokClip.findMany({
      where: { deletedAt: null },
      select: { id: true, status: true, category: true, cost: true, createdAt: true, updatedAt: true },
    }),
    db.linkedinPost.findMany({
      where: { deletedAt: null },
      select: { id: true, status: true, category: true, cost: true, createdAt: true, updatedAt: true },
    }),
    derivePublishDates(db, "youtube"),
    derivePublishDates(db, "tiktok"),
    derivePublishDates(db, "linkedin"),
    db.goal.findFirst({ where: { platform: "YOUTUBE" }, select: { id: true } }),
    db.goal.findFirst({ where: { platform: "TIKTOK" }, select: { id: true } }),
    db.goal.findFirst({ where: { platform: "LINKEDIN" }, select: { id: true } }),
    db.category.findMany({ select: { key: true }, orderBy: { order: "asc" } }),
  ]);

  type PublishedItem = {
    id: string;
    category: string;
    cost: number;
    createdAt: Date;
    publishedAt: Date;
    /** False for content published before the activity log existed to record it — updatedAt is a guess, not a real timestamp. */
    hasReliableDate: boolean;
    platform: ItemKind;
  };

  function toPublished<T extends { id: string; status: string; category: string; cost: number; createdAt: Date; updatedAt: Date }>(
    rows: T[],
    doneStatus: string,
    dated: Map<string, Date>,
    platform: ItemKind
  ): PublishedItem[] {
    return rows
      .filter((r) => r.status === doneStatus)
      .map((r) => {
        const derived = dated.get(r.id);
        return {
          id: r.id,
          category: r.category,
          cost: r.cost,
          createdAt: r.createdAt,
          publishedAt: derived ?? r.updatedAt,
          hasReliableDate: derived != null,
          platform,
        };
      });
  }

  // Every published/posted item, for counts that don't depend on *when* (totals, category mix, spend).
  const allPublished: PublishedItem[] = [
    ...toPublished(videos, "PUBLISHED", youtubePublish, "youtube"),
    ...toPublished(clips, "POSTED", tiktokPublish, "tiktok"),
    ...toPublished(posts, "POSTED", linkedinPublish, "linkedin"),
  ];

  // Recency counts tolerate an approximate date (worst case, an item lands in the
  // adjacent week) — showing a false zero because older content predates the
  // activity log would be worse, so these use the best available date, falling
  // back to updatedAt.
  const publishedLast30Days = allPublished.filter((p) => p.publishedAt >= since30d).length;

  const recentPublished = allPublished.filter((p) => p.publishedAt >= sinceWeeks);
  const videosPerWeek = Math.round((recentPublished.length / weeks) * 10) / 10;

  // Cycle time is different: a wrong number here isn't "off by a few days," it can
  // be nonsensically small or large (createdAt vs. an unrelated later edit), so it
  // only uses items with a real activity-log-derived publish moment.
  const datedForCycleTime = allPublished.filter((p) => p.hasReliableDate);
  const cycleTimes = datedForCycleTime
    .map((p) => (p.publishedAt.getTime() - p.createdAt.getTime()) / DAY_MS)
    .filter((d) => d >= 0);
  const avgIdeaToPublishedDays = cycleTimes.length
    ? Math.round((cycleTimes.reduce((a, b) => a + b, 0) / cycleTimes.length) * 10) / 10
    : null;
  const cycleTimeSampleSize = cycleTimes.length;

  const spendable = allPublished.filter((p) => p.cost > 0);
  const avgSpendPerVideo = spendable.length
    ? Math.round(spendable.reduce((a, p) => a + p.cost, 0) / spendable.length)
    : 0;

  const totalActive = videos.length + clips.length + posts.length;
  const publishedCount = allPublished.length;
  const inPipeline = totalActive - publishedCount;
  const completionRatePct = totalActive > 0 ? Math.round((publishedCount / totalActive) * 100) : null;

  async function gained30d(goalId: string | undefined): Promise<number | null> {
    if (!goalId) return null;
    const [latest, baseline] = await Promise.all([
      db.goalSnapshot.findFirst({ where: { goalId }, orderBy: { capturedAt: "desc" } }),
      db.goalSnapshot.findFirst({ where: { goalId, capturedAt: { lte: since30d } }, orderBy: { capturedAt: "desc" } }),
    ]);
    if (!latest) return null;
    const base = baseline ?? (await db.goalSnapshot.findFirst({ where: { goalId }, orderBy: { capturedAt: "asc" } }));
    if (!base || base.id === latest.id) return null;
    return latest.value - base.value;
  }

  const [subsGained30d, followersGained30d, linkedinFollowersGained30d] = await Promise.all([
    gained30d(youtubeGoal?.id),
    gained30d(tiktokGoal?.id),
    gained30d(linkedinGoal?.id),
  ]);

  const weekMap = new Map<string, WeekBucket>();
  for (const p of recentPublished) {
    const wk = isoWeekStart(p.publishedAt);
    const bucket = weekMap.get(wk) ?? { weekStart: wk, youtube: 0, tiktok: 0, linkedin: 0 };
    bucket[p.platform] += 1;
    weekMap.set(wk, bucket);
  }
  const weeklyOutput: WeekBucket[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const wk = isoWeekStart(new Date(now.getTime() - i * 7 * DAY_MS));
    weeklyOutput.push(weekMap.get(wk) ?? { weekStart: wk, youtube: 0, tiktok: 0, linkedin: 0 });
  }

  const categoryCounts = new Map<string, number>();
  for (const p of allPublished) {
    categoryCounts.set(p.category, (categoryCounts.get(p.category) ?? 0) + 1);
  }
  const categoryMix: CategoryMix[] = categories.map(({ key }) => ({
    category: key,
    count: categoryCounts.get(key) ?? 0,
  }));

  return {
    publishedLast30Days,
    videosPerWeek,
    avgIdeaToPublishedDays,
    cycleTimeSampleSize,
    avgSpendPerVideo,
    subsGained30d,
    followersGained30d,
    linkedinFollowersGained30d,
    inPipeline,
    completionRatePct,
    weeklyOutput,
    categoryMix,
  };
}
