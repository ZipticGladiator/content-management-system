-- CreateEnum
CREATE TYPE "LinkedinStatus" AS ENUM ('IDEA', 'DRAFT', 'VISUALS', 'REVIEW', 'SCHEDULED', 'POSTED');

-- AlterEnum
ALTER TYPE "InspirationPlatform" ADD VALUE 'LINKEDIN';

-- AlterEnum
ALTER TYPE "GoalPlatform" ADD VALUE 'LINKEDIN';

-- AlterTable
ALTER TABLE "Script" ADD COLUMN     "linkedinPostId" TEXT;

-- AlterTable
ALTER TABLE "Comment" ADD COLUMN     "linkedin_post_id" TEXT;

-- AlterTable
ALTER TABLE "Attachment" ADD COLUMN     "linkedin_post_id" TEXT;

-- AlterTable
ALTER TABLE "Asset" ADD COLUMN     "linkedin_post_id" TEXT;

-- CreateTable
CREATE TABLE "LinkedinPost" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "pitch" TEXT NOT NULL DEFAULT '',
    "category" TEXT NOT NULL DEFAULT '',
    "status" "LinkedinStatus" NOT NULL DEFAULT 'IDEA',
    "dueDate" TIMESTAMP(3),
    "cost" INTEGER NOT NULL DEFAULT 0,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "editor" TEXT NOT NULL DEFAULT '',
    "url" TEXT NOT NULL DEFAULT '',
    "notes" TEXT NOT NULL DEFAULT '',
    "deletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "orgId" TEXT NOT NULL,

    CONSTRAINT "LinkedinPost_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LinkedinPost_deletedAt_idx" ON "LinkedinPost"("deletedAt");

-- CreateIndex
CREATE INDEX "LinkedinPost_orgId_idx" ON "LinkedinPost"("orgId");

-- CreateIndex
CREATE UNIQUE INDEX "Script_linkedinPostId_key" ON "Script"("linkedinPostId");

-- CreateIndex
CREATE INDEX "Comment_linkedin_post_id_idx" ON "Comment"("linkedin_post_id");

-- CreateIndex
CREATE INDEX "Attachment_linkedin_post_id_idx" ON "Attachment"("linkedin_post_id");

-- CreateIndex
CREATE INDEX "Asset_linkedin_post_id_idx" ON "Asset"("linkedin_post_id");

-- AddForeignKey
ALTER TABLE "LinkedinPost" ADD CONSTRAINT "LinkedinPost_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Script" ADD CONSTRAINT "Script_linkedinPostId_fkey" FOREIGN KEY ("linkedinPostId") REFERENCES "LinkedinPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_linkedin_post_id_fkey" FOREIGN KEY ("linkedin_post_id") REFERENCES "LinkedinPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Attachment" ADD CONSTRAINT "Attachment_linkedin_post_id_fkey" FOREIGN KEY ("linkedin_post_id") REFERENCES "LinkedinPost"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Asset" ADD CONSTRAINT "Asset_linkedin_post_id_fkey" FOREIGN KEY ("linkedin_post_id") REFERENCES "LinkedinPost"("id") ON DELETE SET NULL ON UPDATE CASCADE;

