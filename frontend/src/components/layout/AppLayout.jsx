import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import BrandLogo from "../../assets/BrandLogo";
import { useAuth } from "../../hooks/useAuth";
import { getDashboard } from "../../api/orders";

const API_BASE = (import.meta.env.VITE_API_URL ?? "")
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function getAvatarSrc(avatarPath) {
  if (!avatarPath) return null;
  if (avatarPath.startsWith("http")) return avatarPath;
  const normalized = avatarPath.replace(/^\/+/, "");
  return `${API_BASE}/uploads/${normalized}`;
}

function isTodayDate(dateVal) {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

function DashboardGridIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <rect x="2.5" y="2.5" width="6" height="6" rx="1.5" />
      <rect x="11.5" y="2.5" width="6" height="6" rx="1.5" opacity="0.7" />
      <rect x="2.5" y="11.5" width="6" height="6" rx="1.5" opacity="0.7" />
      <rect x="11.5" y="11.5" width="6" height="6" rx="1.5" />
    </svg>
  );
}

function NewOrderIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M4 2.5A1.5 1.5 0 0 0 2.5 4v12A1.5 1.5 0 0 0 4 17.5h12a1.5 1.5 0 0 0 1.5-1.5V4A1.5 1.5 0 0 0 16 2.5H4Zm6.75 4.25a.75.75 0 0 0-1.5 0v2.5h-2.5a.75.75 0 0 0 0 1.5h2.5v2.5a.75.75 0 0 0 1.5 0v-2.5h2.5a.75.75 0 0 0 0-1.5h-2.5v-2.5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function OrdersBoxIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path d="M3 4.75A1.75 1.75 0 0 1 4.75 3h10.5A1.75 1.75 0 0 1 17 4.75v1.5A1.75 1.75 0 0 1 15.25 8H4.75A1.75 1.75 0 0 1 3 6.25v-1.5Z" />
      <path
        fillRule="evenodd"
        d="M4 9.25h12V15.5A1.5 1.5 0 0 1 14.5 17h-9A1.5 1.5 0 0 1 4 15.5V9.25Zm3.5 2.5a.75.75 0 0 0 0 1.5h5a.75.75 0 0 0 0-1.5h-5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CollectionBagIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M6.5 5a3.5 3.5 0 1 1 7 0v1h1.75A1.75 1.75 0 0 1 17 7.75v7.5A2.75 2.75 0 0 1 14.25 18h-8.5A2.75 2.75 0 0 1 3 15.25v-7.5A1.75 1.75 0 0 1 4.75 6H6.5V5Zm1.5 1h4V5a2 2 0 1 0-4 0v1Zm4.78 4.22a.75.75 0 0 0-1.06 0l-2.47 2.47-.97-.97a.75.75 0 1 0-1.06 1.06l1.5 1.5a.75.75 0 0 0 1.06 0l3-3a.75.75 0 0 0 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function CustomersIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path d="M7.5 8.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM13.5 9.5a2.25 2.25 0 1 0 0-4.5 2.25 2.25 0 0 0 0 4.5ZM2.5 15.25C2.5 12.63 4.63 10.5 7.25 10.5h.5c2.62 0 4.75 2.13 4.75 4.75v.75a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-.75ZM13.85 11.2c1.82.34 3.15 1.94 3.15 3.85v.95a1 1 0 0 1-1 1h-2.12a2.4 2.4 0 0 0 .12-.75v-1c0-1.56-.56-2.99-1.49-4.1.44.03.9.04 1.34.05Z" />
    </svg>
  );
}

function PricingTagIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" className={className} aria-hidden="true">
      <path
        fillRule="evenodd"
        d="M3.5 3.5A1.5 1.5 0 0 1 5 2h4.586a1.5 1.5 0 0 1 1.06.44l6.915 6.914a1.5 1.5 0 0 1 0 2.121l-5.086 5.086a1.5 1.5 0 0 1-2.121 0L3.44 9.646A1.5 1.5 0 0 1 3 8.586V5A1.5 1.5 0 0 1 3.5 3.5Zm3 2A1.25 1.25 0 1 0 6.5 8a1.25 1.25 0 0 0 0-2.5Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function SearchIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
      <circle cx="8.75" cy="8.75" r="5.5" />
      <path strokeLinecap="round" d="m13 13 3.75 3.75" />
    </svg>
  );
}

function BellIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6" className={className} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M15 7.5a5 5 0 1 0-10 0c0 4.5-2 5.75-2 5.75h14s-2-1.25-2-5.75ZM8.5 16a1.5 1.5 0 0 0 3 0"
      />
    </svg>
  );
}

function ChevronDownIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="m6 8 4 4 4-4" />
    </svg>
  );
}

function LogoutIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.75" className={className} aria-hidden="true">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M12.5 5.5V4a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 0 3.5 4v12A1.5 1.5 0 0 0 5 17.5h6a1.5 1.5 0 0 0 1.5-1.5v-1.5M9 10h8m0 0-2.5-2.5M17 10l-2.5 2.5"
      />
    </svg>
  );
}

const navItems = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: DashboardGridIcon,
    iconBoxClass: "bg-pink-50 text-pink-500",
  },
  {
    to: "/orders/new",
    label: "New Order",
    icon: NewOrderIcon,
    iconBoxClass: "bg-indigo-50 text-indigo-500",
  },
  {
    to: "/orders",
    label: "Orders",
    end: true,
    icon: OrdersBoxIcon,
    iconBoxClass: "bg-amber-50 text-amber-500",
  },
  {
    to: "/collection",
    label: "Collection",
    icon: CollectionBagIcon,
    iconBoxClass: "bg-emerald-50 text-emerald-500",
  },
  {
    to: "/customers",
    label: "Customers",
    icon: CustomersIcon,
    iconBoxClass: "bg-sky-50 text-sky-500",
  },
  {
    to: "/pricing",
    label: "Clothing Prices",
    icon: PricingTagIcon,
    iconBoxClass: "bg-blue-50 text-blue-600",
  },
];

function ProfileAvatar({ user, size = "md" }) {
  const src = getAvatarSrc(user?.avatar_path);
  const sizeClass = size === "lg" ? "h-11 w-11 text-sm" : "h-9 w-9 text-xs";

  return (
    <span className="relative inline-flex shrink-0">
      {src ? (
        <img
          src={src}
          alt={user?.name || "User"}
          className={`${sizeClass} rounded-full object-cover ring-2 ring-brand-100`}
        />
      ) : (
        <span
          className={`${sizeClass} inline-flex items-center justify-center rounded-full bg-brand-600 font-bold text-white ring-2 ring-brand-100`}
        >
          {getInitials(user?.name)}
        </span>
      )}
      <span
        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white"
        aria-hidden="true"
      />
    </span>
  );
}

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [navSearch, setNavSearch] = useState("");
  const profileMenuRef = useRef(null);
  const notifMenuRef = useRef(null);

  useEffect(() => {
    let active = true;
    getDashboard()
      .then((data) => {
        if (!active) return;
        const list = (data.recentActiveBatches ?? []).filter(
          (b) => (b.days_overdue ?? 0) > 0 || isTodayDate(b.collection_date),
        );
        setAlerts(list);
      })
      .catch(() => {
        if (active) setAlerts([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setProfileOpen(false);
        setNotifOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  async function handleLogout() {
    setMobileOpen(false);
    setProfileOpen(false);
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  }

  function handleNavSearchSubmit(e) {
    e.preventDefault();
    const q = navSearch.trim();
    navigate(q ? `/orders?search=${encodeURIComponent(q)}` : "/orders");
  }

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white p-4">
      <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
        <BrandLogo className="h-9 w-9 shrink-0" />
        <p className="truncate text-base font-bold text-slate-900">
          Laundry Manager
        </p>
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-1.5" aria-label="App navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  isActive
                    ? "bg-brand-50 font-semibold text-brand-900 ring-1 ring-brand-200/80"
                    : "font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`
              }
            >
              <span
                className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.iconBoxClass}`}
              >
                <Icon className="h-4 w-4" />
              </span>
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#f6f8fc] text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200/80 bg-white lg:block">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-4">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              Menu
            </button>

            <p className="truncate text-base font-semibold text-slate-900 sm:text-lg">
              Welcome back {user?.name || "there"},
            </p>

            <form
              onSubmit={handleNavSearchSubmit}
              className="hidden max-w-md flex-1 md:block"
            >
              <div className="relative flex items-center">
                <SearchIcon className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="search"
                  value={navSearch}
                  onChange={(e) => setNavSearch(e.target.value)}
                  placeholder="Search orders or customers..."
                  className="h-10 w-full rounded-full border border-slate-200 bg-[#f6f8fc] pl-10 pr-4 text-sm text-slate-900 outline-none transition-colors focus:border-brand-500 focus:bg-white"
                />
              </div>
            </form>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell Bar */}
            <div className="relative" ref={notifMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200/90 bg-white text-slate-600 transition-colors hover:border-brand-200 hover:bg-brand-50/50 hover:text-brand-700"
              >
                <BellIcon className="h-5 w-5" />
                {alerts.length > 0 && (
                  <span className="absolute right-2 top-2 flex h-2.5 w-2.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                    <h3 className="text-sm font-bold text-slate-900">
                      Notifications
                    </h3>
                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                      {alerts.length} alert{alerts.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                    {alerts.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-500">
                        No overdue orders or pickups due today.
                      </p>
                    ) : (
                      alerts.map((order) => {
                        const overdueDays = order.days_overdue ?? 0;
                        return (
                          <Link
                            key={order.order_id}
                            to="/collection"
                            onClick={() => setNotifOpen(false)}
                            className="flex items-start justify-between gap-3 rounded-xl p-2.5 transition-colors hover:bg-slate-50"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-900">
                                {order.order_code} &bull; {order.customer_name}
                              </p>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Status: {order.status}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                overdueDays > 0
                                  ? "bg-rose-50 text-rose-600"
                                  : "bg-brand-50 text-brand-700"
                              }`}
                            >
                              {overdueDays > 0 ? `${overdueDays}d late` : "Due today"}
                            </span>
                          </Link>
                        );
                      })
                    )}
                  </div>

                  <div className="mt-2 border-t border-slate-100 pt-2">
                    <Link
                      to="/collection"
                      onClick={() => setNotifOpen(false)}
                      className="block rounded-lg py-1.5 text-center text-xs font-semibold text-brand-600 hover:bg-brand-50"
                    >
                      Open Collection Queue →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown Pill */}
            <div className="relative" ref={profileMenuRef}>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white py-1 pl-1.5 pr-3 shadow-2xs transition-colors hover:border-brand-200 hover:bg-brand-50/50"
              >
                <ProfileAvatar user={user} />
                <span className="hidden max-w-[140px] truncate text-sm font-semibold text-slate-800 sm:inline">
                  {user?.name}
                </span>
                <ChevronDownIcon
                  className={`h-4 w-4 text-slate-400 transition-transform ${
                    profileOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg"
                >
                  <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
                    <ProfileAvatar user={user} size="lg" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
                        {user?.name}
                      </p>
                      {user?.email && (
                        <p className="truncate text-xs text-slate-500">
                          {user.email}
                        </p>
                      )}
                      <span className="mt-1 inline-block rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-brand-700">
                        {user?.role}
                      </span>
                    </div>
                  </div>

                  {user?.created_at && (
                    <p className="mt-2 px-3 text-[11px] text-slate-500">
                      Joined {new Date(user.created_at).toLocaleDateString()}
                    </p>
                  )}

                  <div className="my-2 border-t border-slate-100" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                  >
                    <LogoutIcon className="h-4 w-4" />
                    <span>Log out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
