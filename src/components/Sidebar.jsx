import React, { useEffect, useState } from "react";
import { NavLink } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import {
  BadgeDollarSign,
  CalendarArrowUp,
  Home,
  LogOut,
  Menu as MenuIcon,
  PackageOpen,
  SquareMenu,
  User,
  X,
} from "lucide-react";

const staffNav = [
  { path: "/pos", label: "Point of sale", icon: BadgeDollarSign },
  { path: "/orders", label: "Orders", icon: CalendarArrowUp },
  { path: "/inventory", label: "Inventorys Reports", icon: PackageOpen },
];

const adminNav = [
  { path: "/dashboard", label: "Dashboard", icon: Home },
  { path: "/menu", label: "Menu Management", icon: SquareMenu },
];

/*
 * Shared sidebar content (logo, navigation, user + logout).
 *
 * It is rendered twice from <Sidebar />:
 *   - inside the fixed left column on large screens (lg and up)
 *   - inside the slide-out drawer on phones and tablets
 *
 * onNavigate lets the drawer close itself after a link is tapped.
 */
function SidebarContent({ onNavigate }) {
  const navigate = useNavigate();

  const role = localStorage.getItem("app_user_role");
  const isAdmin = role === "admin";

  const getNavLinkClass = ({ isActive }) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left ${
      isActive
        ? "bg-rose-500 text-white font-semibold shadow-sm border-r-10 border-rose-400"
        : "text-white border-rose-400"
    }`;

  const handleLogout = () => {
    // Clear session storage
    localStorage.removeItem("app_active_session");
    localStorage.removeItem("app_user_role");

    // Redirect back to login screen
    navigate("/login", { replace: true });
  };

  return (
    <>
      <div className="space-y-6 overflow-y-auto min-h-0">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 bg-amber-400 rounded-xl flex items-center justify-center text-3xl shrink-0">
            J
          </div>
          <div className="flex flex-col">
            <span className="text-white font-bold text-lg leading-tight">
              JavaScript
            </span>
            <span className="text-xs text-yellow-300 font-normal">Welcome</span>
          </div>
        </div>

        <div>
          <h2 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 pt-3 pb-2">
            Staff
          </h2>
          <nav className="space-y-1 ">
            {staffNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onNavigate}
                  className={getNavLinkClass}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        <div>
          <h2 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 pt-3 pb-2">
            Admin
          </h2>
          <nav className="space-y-1">
            {adminNav.map((item) => {
              const Icon = item.icon;
              if (!isAdmin) {
                return (
                  <div
                    key={item.path}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 bg-gray-400/20 cursor-not-allowed opacity-60"
                  >
                    <Icon className="w-5 h-5 shrink-0 text-gray-500" />
                    <span>{item.label}</span>
                  </div>
                );
              }
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={onNavigate}
                  className={getNavLinkClass}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
            <User className="w-5 h-5" />
          </div>

          <div className="flex flex-col">
            <span className="text-slate-200 font-semibold text-xs">
              {isAdmin ? "Admin" : "Cashier #01"}
            </span>

            <span className="text-white text-[11px]">
              {isAdmin ? "Administrator" : "Active Shift"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          aria-label="Logout"
          className="text-white hover:text-red-400 p-2 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </>
  );
}

function Sidebar() {
  const [drawerOpen, setDrawerOpen] = useState(false);

  const closeDrawer = () => setDrawerOpen(false);

  /*
   * Close the drawer with the Escape key (only while it is open).
   */
  useEffect(() => {
    if (!drawerOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [drawerOpen]);

  return (
    <>
      {/* =====================================================
          DESKTOP SIDEBAR (lg and up) - same as before
      ====================================================== */}
      <aside className="hidden lg:flex w-64 h-full bg-blue-400 text-white p-5 flex-col justify-between font-medium text-sm shrink-0 border-slate-800 select-none">
        <SidebarContent />
      </aside>

      {/* =====================================================
          MOBILE / TABLET TOP BAR (below lg)
      ====================================================== */}
      <header className="lg:hidden shrink-0 h-14 px-3 flex items-center gap-3 bg-blue-400 text-white select-none shadow-sm">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label="Open menu"
          aria-expanded={drawerOpen}
          aria-controls="mobile-sidebar"
          className="w-10 h-10 -ml-1 rounded-lg flex items-center justify-center text-white hover:bg-white/15 active:bg-white/25 transition-colors cursor-pointer border-none bg-transparent"
        >
          <MenuIcon className="w-6 h-6" />
        </button>

        <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center text-xl font-medium shrink-0">
          J
        </div>

        <span className="font-bold text-base leading-tight truncate">
          JavaScript
        </span>
      </header>

      {/* =====================================================
          MOBILE / TABLET DRAWER (below lg)
      ====================================================== */}
      <div
        onClick={closeDrawer}
        aria-hidden="true"
        className={`lg:hidden fixed inset-0 z-[60] bg-black/40 transition-opacity duration-200 ${
          drawerOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      <aside
        id="mobile-sidebar"
        inert={!drawerOpen}
        aria-label="Main menu"
        className={`lg:hidden fixed inset-y-0 left-0 z-[61] w-72 max-w-[85vw] bg-blue-400 text-white p-5 flex flex-col justify-between gap-4 font-medium text-sm shadow-2xl select-none transition-transform duration-200 ease-out ${
          drawerOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          type="button"
          onClick={closeDrawer}
          aria-label="Close menu"
          className="absolute top-3 right-3 w-9 h-9 rounded-lg flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer border-none bg-transparent"
        >
          <X className="w-5 h-5" />
        </button>

        <SidebarContent onNavigate={closeDrawer} />
      </aside>
    </>
  );
}

export default Sidebar;
