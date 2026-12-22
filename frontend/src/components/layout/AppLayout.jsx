import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import BrandLogo from "../../assets/BrandLogo";
import Avatar from "../ui/Avatar";
import { useAuth } from "../../hooks/useAuth";

export default function AppLayout() {
  const { user, logout, isOwner } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { to: "/dashboard", label: "Dashboard" },
    { to: "/orders/new", label: "New Order" },
    { to: "/orders", label: "Orders", end: true },
    { to: "/collection", label: "Collection" },
    { to: "/customers", label: "Customers" },
    { to: "/pricing", label: "Clothing Prices" },
    { to: "/profile", label: "Profile & Uploads" },
    ...(isOwner ? [{ to: "/admin/users", label: "Manage Users" }] : []),
  ];

  const todayFormatted = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  async function handleLogout() {
    setMobileOpen(false);
    try {
      await logout();
    } finally {
      navigate("/login");
    }
  }

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white p-4">
      <div>
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <BrandLogo className="h-9 w-9 shrink-0" />
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-slate-900">
              Laundry Manager
            </p>
            <p className="truncate text-[11px] text-slate-500">
              Kathmandu Branch (Staff Portal)
            </p>
          </div>
        </div>

        <nav className="mt-4 flex flex-col gap-1" aria-label="App navigation">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-brand-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
        <div className="flex items-center gap-2.5">
          <Avatar user={user} size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-slate-900">
              {user?.name}
            </p>
            <p className="text-xs capitalize text-slate-500">
              {user?.role} &bull; {user?.shift || "Morning"}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-3 w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-50"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              Menu
            </button>
            <p className="hidden text-sm font-medium text-slate-700 sm:block">
              Everest Laundry Services{" "}
              <span className="text-slate-400">• Thamel, Kathmandu</span>
            </p>
          </div>

          <div className="flex items-center gap-4 text-right">
            <span className="hidden rounded-lg border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 md:inline-block">
              Today: {todayFormatted}
            </span>
            <Avatar user={user} size="sm" />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
