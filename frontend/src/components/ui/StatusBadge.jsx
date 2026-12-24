const badgeStyles = {
  Received: "bg-sky-50 text-sky-800 border-sky-200",
  Washing: "bg-indigo-50 text-indigo-800 border-indigo-200",
  Ready: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Collected: "bg-slate-100 text-slate-700 border-slate-200",
};

const dotStyles = {
  Received: "bg-sky-600",
  Washing: "bg-indigo-600",
  Ready: "bg-emerald-600",
  Collected: "bg-slate-500",
};

export default function StatusBadge({ status, label }) {
  const key = badgeStyles[status] ? status : "Received";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyles[key]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[key]}`} />
      {label ?? key}
    </span>
  );
}

export function OverdueFlag({ daysOverdue }) {
  if (!daysOverdue || daysOverdue <= 0) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-semibold text-red-700">
      Overdue ({daysOverdue}d)
    </span>
  );
}
