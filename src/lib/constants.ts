export const STATUSES = [
  "OPEN",
  "IN_REVIEW",
  "APPROVED",
  "REJECTED",
  "COMPLETED",
] as const;

export const REASONS = [
  "DAMAGED",
  "WRONG_ITEM",
  "SIZE_ISSUE",
  "NOT_AS_DESCRIBED",
  "CHANGED_MIND",
] as const;

export const RESOLUTIONS = [
  "REFUND",
  "REPLACEMENT",
  "STORE_CREDIT",
] as const;

export const SORT_OPTIONS = [
  "newest",
  "oldest",
  "customer_asc",
  "customer_desc",
] as const;

export type RequestStatus = (typeof STATUSES)[number];
export type ReturnReason = (typeof REASONS)[number];
export type Resolution = (typeof RESOLUTIONS)[number];
export type SortOption = (typeof SORT_OPTIONS)[number];

export const STATUS_LABELS: Record<RequestStatus, string> = {
  OPEN: "Open",
  IN_REVIEW: "In Review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  COMPLETED: "Completed",
};

export const REASON_LABELS: Record<ReturnReason, string> = {
  DAMAGED: "Damaged",
  WRONG_ITEM: "Wrong Item",
  SIZE_ISSUE: "Size Issue",
  NOT_AS_DESCRIBED: "Not As Described",
  CHANGED_MIND: "Changed Mind",
};

export const RESOLUTION_LABELS: Record<Resolution, string> = {
  REFUND: "Refund",
  REPLACEMENT: "Replacement",
  STORE_CREDIT: "Store Credit",
};

export const ALLOWED_TRANSITIONS: Record<
  RequestStatus,
  readonly RequestStatus[]
> = {
  OPEN: ["IN_REVIEW"],
  IN_REVIEW: ["APPROVED", "REJECTED"],
  APPROVED: ["COMPLETED"],
  REJECTED: [],
  COMPLETED: [],
};

export const EDITABLE_STATUSES: readonly RequestStatus[] = [
  "OPEN",
  "IN_REVIEW",
];

export const REMOVABLE_STATUSES: readonly RequestStatus[] = [
  "OPEN",
  "REJECTED",
];

export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 50;
export const SEARCH_DEBOUNCE_MS = 350;

export function canTransition(
  current: RequestStatus,
  next: RequestStatus
): boolean {
  return ALLOWED_TRANSITIONS[current].includes(next);
}

export function canEdit(status: RequestStatus): boolean {
  return EDITABLE_STATUSES.includes(status);
}

export function canRemove(status: RequestStatus): boolean {
  return REMOVABLE_STATUSES.includes(status);
}