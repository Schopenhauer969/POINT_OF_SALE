import React from "react";
import { NavLink } from "react-router-dom";
import Logo from "../assets/js.jpg";
import { useNavigate } from "react-router-dom";
import {
  BadgeDollarSign,
  CalendarArrowUp,
  Home,
  LogOut,
  PackageOpen,
  ScrollText,
  SquareMenu,
  Table,
  User,
  Users,
  Wallet,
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

function Sidebar() {
  const getNavLinkClass = ({ isActive }) =>
    `w-full flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all text-left ${
      isActive
        ? "bg-rose-500 text-white font-semibold shadow-sm border-r-10 border-rose-400"
        : "text-white border-rose-400"
    }`;

  const navigate = useNavigate();

  const handleLogout = () => {
    // Clear session storage
    localStorage.removeItem("app_active_session");
    localStorage.removeItem("app_user_role");

    // Redirect back to login screen
    navigate("/login", { replace: true });
  };
  return (
    <aside className="w-64 h-screen bg-blue-400 text-white p-5 flex flex-col justify-between font-medium text-sm shrink-0 border-slate-800 select-none">
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <img
            src={Logo}
            alt="JavaScript POS Logo"
            className="w-11 h-11 rounded-xl object-cover"
          />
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
          {" "}
          <h2 className="text-xs font-semibold text-white uppercase tracking-wider mb-2 pt-3 pb-2">
            {" "}
            Admin{" "}
          </h2>{" "}
          <nav className="space-y-1">
            {" "}
            {adminNav.map((item) => {
              const Icon = item.icon;
              const isAdmin = localStorage.getItem("app_user_role") === "admin";
              if (!isAdmin) {
                return (
                  <div
                    key={item.path}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-gray-500 bg-gray-400/20 cursor-not-allowed opacity-60"
                  >
                    {" "}
                    <Icon className="w-5 h-5 shrink-0 text-gray-500" />{" "}
                    <span>{item.label}</span>{" "}
                  </div>
                );
              }
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={getNavLinkClass}
                >
                  {" "}
                  <Icon className="w-5 h-5 shrink-0" />{" "}
                  <span>{item.label}</span>{" "}
                </NavLink>
              );
            })}{" "}
          </nav>{" "}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-slate-300">
            <User className="w-5 h-5" />
          </div>

          <div className="flex flex-col">
            <span className="text-slate-200 font-semibold text-xs">
              {localStorage.getItem("app_user_role") === "admin"
                ? "Admin"
                : "Cashier #01"}
            </span>

            <span className="text-white text-[11px]">
              {localStorage.getItem("app_user_role") === "admin"
                ? "Administrator"
                : "Active Shift"}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Logout"
          className="text-white hover:text-red-400 p-2 rounded-lg hover:bg-slate-800 transition-colors flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </aside>
  );
}

export default Sidebar;
