export const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_REVIEW: "Pending review",
  UNDER_REVIEW: "Under review",
  PUBLISHED: "Published",
  NEEDS_REVISION: "Needs revision",
  ARCHIVED: "Archived",
};

export const STATUS_DOT: Record<string, string> = {
  DRAFT: "bg-smoke",
  PENDING_REVIEW: "bg-gold",
  UNDER_REVIEW: "bg-wire",
  PUBLISHED: "bg-parchment",
  NEEDS_REVISION: "bg-gold opacity-60",
  ARCHIVED: "bg-smoke opacity-40",
};
