import { STATUS_LABEL, type Status } from "./content.ts";

const STYLE: Record<Status, string> = {
  now: "border-emerald-500/40 bg-emerald-500/10 text-emerald-400",
  building: "border-sky-500/40 bg-sky-500/10 text-sky-400",
  planned: "border-amber-500/40 bg-amber-500/10 text-amber-400",
};

/** "Available now", "In development" or "Planned": every capability on the page says which. */
export function StatusBadge({ status, className = "" }: { status: Status; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${STYLE[status]} ${className}`}
    >
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  );
}
