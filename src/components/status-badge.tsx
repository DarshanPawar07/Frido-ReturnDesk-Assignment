import {
  STATUS_LABELS,
  REASON_LABELS,
  type RequestStatus,
  type ReturnReason,
} from "@/lib/constants";

const statusStyles: Record<
  RequestStatus,
  { badge: string; dot: string }
> = {
  OPEN: {
    badge: "bg-blue-50 text-blue-700 ring-blue-100",
    dot: "bg-blue-500",
  },

  IN_REVIEW: {
    badge: "bg-amber-50 text-amber-800 ring-amber-100",
    dot: "bg-amber-500",
  },

  APPROVED: {
    badge: "bg-green-50 text-green-700 ring-green-100",
    dot: "bg-green-500",
  },

  REJECTED: {
    badge: "bg-red-50 text-red-700 ring-red-100",
    dot: "bg-red-500",
  },

  COMPLETED: {
    badge: "bg-slate-100 text-slate-600 ring-slate-200",
    dot: "bg-slate-500",
  },
};

export default function StatusBadge({
  status,
}: {
  status: RequestStatus;
}) {
  const style = statusStyles[status];

  return (
    <span
      className={`inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${style.badge}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${style.dot}`}
      />

      {STATUS_LABELS[status]}
    </span>
  );
}

export function ReasonBadge({
  reason,
}: {
  reason: ReturnReason;
}) {
  return (
    <span className="inline-flex w-fit whitespace-nowrap rounded-md border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-600">
      {REASON_LABELS[reason]}
    </span>
  );
}