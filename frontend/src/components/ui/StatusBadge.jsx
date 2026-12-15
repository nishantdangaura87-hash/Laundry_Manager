const badgeStyles = {
  Received: "bg-sky-50 text-sky-700 border-sky-200",
  Washing: "bg-indigo-50 text-indigo-700 border-indigo-200",
  Ready: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Collected: "bg-slate-100 text-slate-600 border-slate-200",
  Overdue: "bg-red-50 text-red-700 border-red-200",
};

const dotStyles = {
  Received: "bg-sky-500",
  Washing: "bg-indigo-500",
  Ready: "bg-emerald-500",
  Collected: "bg-slate-400",
  Overdue: "bg-red-500",
};

export default function StatusBadge({ status, label }) {
  const key = badgeStyles[status] ? status : "Received";
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeStyles[key]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles[key]}`} />
      {label ?? status}
    </span>
  );
}
