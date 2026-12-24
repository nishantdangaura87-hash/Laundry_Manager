export const KATHMANDU_TIMEZONE = "Asia/Kathmandu";

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export function getKathmanduTodayISO() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: KATHMANDU_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function addDaysToDateISO(dateISO, days) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateISO || ""));
  if (!match) return getKathmanduTodayISO();
  const d = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]) + days),
  );
  return d.toISOString().slice(0, 10);
}

export function extractDateISO(value) {
  if (!value) return "";
  const str = String(value);
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(str);
  return match ? match[1] : "";
}

export function formatCalendarDate(value) {
  const iso = extractDateISO(value);
  if (!iso) return "—";
  const [year, month, day] = iso.split("-");
  const monthName = MONTHS_SHORT[Number(month) - 1] ?? month;
  return `${day} ${monthName} ${year}`;
}

export function isKathmanduToday(value) {
  const iso = extractDateISO(value);
  if (!iso) return false;
  return iso === getKathmanduTodayISO();
}

export function getDaysOverdue(order) {
  if (!order || order.status === "Collected") return 0;
  const dueIso = extractDateISO(order.collection_date);
  if (!dueIso) return 0;
  const todayIso = getKathmanduTodayISO();
  if (dueIso >= todayIso) return 0;
  const [dy, dm, dd] = dueIso.split("-").map(Number);
  const [ty, tm, td] = todayIso.split("-").map(Number);
  const dueUtc = Date.UTC(dy, dm - 1, dd);
  const todayUtc = Date.UTC(ty, tm - 1, td);
  return Math.max(0, Math.round((todayUtc - dueUtc) / 86400000));
}

export function formatKathmanduDateTime(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString("en-GB", {
    timeZone: KATHMANDU_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
