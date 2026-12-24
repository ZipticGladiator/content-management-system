import { NextResponse, type NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ApiError, handle, parseKind, readJson, requireUser } from "@/lib/mobile-api";
import { ITEM_PLATFORM_LABEL, itemLink, kindOfRow } from "@/lib/item-kinds";

export const GET = handle(async (req: NextRequest) => {
  await requireUser(req);
  const [scripts, videosWithoutScript, clipsWithoutScript, postsWithoutScript] = await Promise.all([
    prisma.script.findMany({
      where: { OR: [{ youtubeVideo: { deletedAt: null } }, { tiktokClip: { deletedAt: null } }, { linkedinPost: { deletedAt: null } }] },
      select: {
        id: true,
        body: true,
        status: true,
        updatedAt: true,
        youtubeVideo: { select: { id: true, title: true } },
        tiktokClip: { select: { id: true, title: true } },
        linkedinPost: { select: { id: true, title: true } },
        youtubeVideoId: true,
        tiktokClipId: true,
        linkedinPostId: true,
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.youtubeVideo.findMany({
      where: { script: null, deletedAt: null },
      select: { id: true, title: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.tiktokClip.findMany({
      where: { script: null, deletedAt: null },
      select: { id: true, title: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.linkedinPost.findMany({
      where: { script: null, deletedAt: null },
      select: { id: true, title: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return NextResponse.json({
    scripts: scripts.map((s) => ({
      id: s.id,
      title: s.youtubeVideo?.title ?? s.tiktokClip?.title ?? s.linkedinPost?.title ?? "Untitled",
      platform: ITEM_PLATFORM_LABEL[kindOfRow(s) ?? "youtube"],
      status: s.status,
      updatedAt: s.updatedAt.toISOString(),
      preview: s.body.slice(0, 160),
      wordCount: s.body.trim() ? s.body.trim().split(/\s+/).length : 0,
    })),
    videosWithoutScript,
    clipsWithoutScript,
    postsWithoutScript,
  });
});

/** Body: { kind: "youtube" | "tiktok" | "linkedin", itemId } — starts an empty draft for that video/clip/post. */
export const POST = handle(async (req: NextRequest) => {
  await requireUser(req);
  const body = await readJson<{ kind?: unknown; itemId?: unknown }>(req);
  const kind = parseKind(String(body.kind ?? ""));
  const itemId = typeof body.itemId === "string" ? body.itemId : "";
  if (!itemId) throw new ApiError(400, "itemId is required");

  const existing = await prisma.script.findFirst({
    where: itemLink(kind, itemId),
    select: { id: true },
  });
  if (existing) return NextResponse.json({ id: existing.id });

  const script = await prisma.script.create({
    data: itemLink(kind, itemId),
  });
  revalidatePath("/scripts");
  return NextResponse.json({ id: script.id }, { status: 201 });
});
