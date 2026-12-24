import type { CategoryKey } from "@/lib/pipeline";

export type ItemKind = "youtube" | "tiktok" | "linkedin";

export type PipelineItem = {
  id: string;
  title: string;
  pitch: string;
  category: CategoryKey;
  status: string;
  dueDate: string | null;
  cost: number;
  paid: boolean;
  editor: string;
  url: string;
  topPick: boolean;
  notes: string;
  steps?: Record<string, boolean>;
  scriptId?: string | null;
  commentCount?: number;
  attachmentCount?: number;
};

export type PipelineItemInput = Omit<
  PipelineItem,
  "id" | "scriptId" | "commentCount" | "attachmentCount"
>;

export type CommentEntry = {
  id: string;
  author: string;
  body: string;
  isSystem: boolean;
  createdAt: string;
};

export type AttachmentEntry = {
  id: string;
  label: string;
  url: string;
  createdAt: string;
};

export type StatEntry = {
  label: string;
  value: string;
};

export type TrashEntry = {
  id: string;
  kind: ItemKind;
  title: string;
  category: CategoryKey;
  cost: number;
  deletedAt: string;
};
