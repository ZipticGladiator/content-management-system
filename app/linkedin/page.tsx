import { mapLinkedinPost } from "@/lib/mappers";
import { LINKEDIN_STAGES } from "@/lib/pipeline";
import { requireOrgSession } from "@/lib/org";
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
  const { session, db } = await requireOrgSession();
  const orgId = session.orgId;

  const [posts, editors, categories] = await Promise.all([
    db.linkedinPost.findMany({
      where: { deletedAt: null },
      include: {
        script: { select: { id: true } },
        _count: { select: { comments: true, attachments: true } },
      },
      orderBy: { createdAt: "asc" },
    }),
    db.editor.findMany({ select: { name: true }, orderBy: { name: "asc" } }),
    db.category.findMany({ orderBy: { order: "asc" }, select: { key: true, label: true } }),
  ]);

  return (
    <PipelineBoard
      kind="linkedin"
      orgId={orgId}
      title="LinkedIn pipeline"
      subtitle="Posts, carousels and articles, idea to posted"
      icon={<LinkedInIcon size={36} />}
      initialOpenId={open}
      items={posts.map(mapLinkedinPost)}
      categories={categories}
      stages={LINKEDIN_STAGES}
      showTopPick={false}
      showCostAndEditor
      onCreate={createLinkedinPost.bind(null, orgId)}
      onUpdate={updateLinkedinPost.bind(null, orgId)}
      onDelete={deleteLinkedinPost.bind(null, orgId)}
      onDuplicate={duplicateLinkedinPost.bind(null, orgId)}
      onStatusChange={updateLinkedinStatus.bind(null, orgId)}
      onCategoryChange={updateLinkedinCategory.bind(null, orgId)}
      connectPlatformLabel="LinkedIn"
      editorOptions={editors.map((e) => e.name)}
    />
  );
}
