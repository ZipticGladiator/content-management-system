import { prisma } from "@/lib/prisma";
import { mapLinkedinPost } from "@/lib/mappers";
import { LINKEDIN_STAGES } from "@/lib/pipeline";
import PipelineBoard from "@/components/PipelineBoard";
import LinkedInIcon from "@/components/icons/LinkedInIcon";
import {
  createLinkedinPost,
  deleteLinkedinPost,
  duplicateLinkedinPost,
  updateLinkedinCategory,
  updateLinkedinPost,
  updateLinkedinStatus,
} from "@/app/linkedin/actions";

export const dynamic = "force-dynamic";

// No LinkedIn API connection (its analytics API needs partner approval), so
// unlike the YouTube/TikTok boards there's no connect banner or live stats:
// follower counts are tracked by hand on the Goals page.
export default async function LinkedinPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const { open } = await searchParams;
  const [posts, editors] = await Promise.all([
    prisma.linkedinPost.findMany({
      where: { deletedAt: null },
      include: {
        script: { select: { id: true } },
        _count: { select: { comments: true, attachments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.editor.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
  ]);

  return (
    <PipelineBoard
      kind="linkedin"
      title="LinkedIn pipeline"
      subtitle="Siya | Cybersecurity — posts, carousels and articles, idea to posted"
      icon={<LinkedInIcon size={36} />}
      initialOpenId={open}
      items={posts.map(mapLinkedinPost)}
      stages={LINKEDIN_STAGES}
      showTopPick={false}
      showCostAndEditor
      onCreate={createLinkedinPost}
      onUpdate={updateLinkedinPost}
      onDelete={deleteLinkedinPost}
      onDuplicate={duplicateLinkedinPost}
      onStatusChange={updateLinkedinStatus}
      onCategoryChange={updateLinkedinCategory}
      connectPlatformLabel="LinkedIn"
      editorOptions={editors.map((e) => e.name)}
    />
  );
}
