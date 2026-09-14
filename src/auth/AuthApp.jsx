import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function AuthApp() {
  const navigate = useNavigate();

  const [role, setRole] = useState("cashier");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [alert, setAlert] = useState("");

  const CREDENTIALS = {
    cashier: {
      username: "Cashier",
      password: "Cashier@123",
    },

    admin: {
      username: "Admin",
      password: "Admin@123",
    },
  };

  const handleLogin = (e) => {
    e.preventDefault();
    setAlert("");

    if (role === "customer") {
      localStorage.setItem("app_active_session", "Guest");
      localStorage.setItem("app_user_role", "customer");

      navigate("/pos");

      return;
    }

    const account = CREDENTIALS[role];

    if (username.trim() === account.username && password === account.password) {
      localStorage.setItem("app_active_session", account.username);
      localStorage.setItem("app_user_role", role);

      if (role === "admin") {
        navigate("/dashboard");
      } else {
        navigate("/pos");
      }
    } else {
      setAlert("Invalid username or password.");
    }
  };

  const handleRoleChange = (newRole) => {
    setRole(newRole);
    setUsername("");
    setPassword("");
    setAlert("");

    if (newRole === "customer") {
      localStorage.setItem("app_active_session", "Guest");
      localStorage.setItem("app_user_role", "customer");

      navigate("/pos");
    }
  };

  return (
    <div className="min-h-screen bg-blue-200 flex items-center justify-center px-4 py-10 relative overflow-hidden">
      {/* Background Shapes */}
      <div className="absolute top-0 left-0 w-72 h-72 bg-blue-300/30 rounded-full blur-3xl" />
      <div className="absolute bottom-0 right-0 w-80 h-80 bg-red-300/30 rounded-full blur-3xl" />
      <div className="absolute top-1/2 left-1/2 w-64 h-64 bg-yellow-300/20 rounded-full blur-3xl" />

      {/* Main */}
      <div className="relative w-full max-w-md">
        {/* Logo / Header */}
        <div className="text-center mb-7">
          <div className="relative inline-flex mb-4">
            <div className="absolute -top-2 -right-2 w-5 h-5 bg-yellow-300 rounded-full border-4 border-slate-100" />

            <div className="w-16 h-16 bg-blue-300 rounded-2xl flex items-center justify-center shadow-lg shadow-blue-300/40 rotate-3">
              <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center -rotate-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-7 h-7 text-blue-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3 7h18M5 7v12a2 2 0 002 2h10a2 2 0 002-2V7M8 4h8l2 3H6l2-3zM9 11h6M9 15h6"
                  />
                </svg>
              </div>
            </div>
          </div>

          <h1 className="text-3xl font-extrabold text-slate-800 tracking-tight">
            POS System
          </h1>

          <p className="text-sm text-slate-500 mt-2">
            Welcome back! Sign in to continue.
          </p>
        </div>

        {/* Card */}
        <div className="bg-yellow-200 rounded-3xl border border-slate-200 shadow-xl shadow-slate-300/40 overflow-hidden">
          <div className="p-7 sm:p-8">
            {/* Role */}
            <div className="mb-7 pb-2">
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-bold text-slate-700">
                  Account Type
                </label>

                <span className="text-xs text-slate-400">Choose your role</span>
              </div>

              <div className="grid grid-cols-3 gap-2 p-2 bg-slate-100 rounded-2xl">
                {/* STAFF */}
                <button
                  type="button"
                  onClick={() => {
                    handleRoleChange("cashier");
                  }}
                  className={
                    role === "cashier"
                      ? "py-3 rounded-xl bg-blue-300 text-blue-900 font-bold text-sm shadow-md shadow-blue-300/40 transition-colors duration-200"
                      : "py-3 rounded-xl bg-white text-slate-500 hover:bg-blue-50 hover:text-blue-600 font-semibold text-sm transition-colors duration-200"
                  }
                >
                  Staff
                </button>

                {/* ADMIN */}
                <button
                  type="button"
                  onClick={() => {
                    handleRoleChange("admin");
                  }}
                  className={
                    role === "admin"
                      ? "py-3 rounded-xl bg-red-200 text-red-900 font-bold text-sm shadow-md shadow-red-300/40 transition-colors duration-200"
                      : "py-3 rounded-xl bg-white text-slate-500 hover:bg-red-50 hover:text-red-600 font-semibold text-sm transition-colors duration-200"
                  }
                >
                  Admin
                </button>

                {/* GUEST */}
                <button
                  type="button"
                  onClick={() => {
                    handleRoleChange("customer");
                  }}
                  className={
                    role === "customer"
                      ? "py-3 rounded-xl bg-yellow-300 text-yellow-900 font-bold text-sm shadow-md shadow-yellow-300/40 transition-colors duration-200"
                      : "py-3 rounded-xl bg-white text-slate-500 hover:bg-yellow-50 hover:text-green-700 font-semibold text-sm transition-colors duration-200"
                  }
                >
                  Guest
                </button>
              </div>
            </div>

            {/* Alert */}
            {alert !== "" && (
              <div className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-600 flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-red-300/60 flex items-center justify-center shrink-0">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-5 h-5 text-red-800"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 9v3m0 3h.01M10.29 3.86l-7.82 14a1 1 0 00.87 1.5h17.32a1 1 0 00.87-1.5l-7.82-14a1 1 0 00-1.74 0z"
                    />
                  </svg>
                </div>

                <span className="text-sm font-medium">{alert}</span>
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleLogin}>
              {/* Username */}
              <div className="pb-2 pt-2">
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Username
                </label>

                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.5 20.25a7.5 7.5 0 0115 0"
                      />
                    </svg>
                  </div>

                  <input
                    type="text"
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                    }}
                    placeholder="Enter username"
                    className="w-full pl-12 pr-4 py-3.5 text-base bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-blue-300 focus:ring-4 focus:ring-blue-100 transition-colors duration-200"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="mb-6 pb-3">
                <label className="block text-sm font-bold text-slate-700 mb-2">
                  Password
                </label>

                <div className="relative">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-red-400">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="w-5 h-5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M16.5 10.5V7.75a4.5 4.5 0 00-9 0v2.75M6 10.5h12a1.5 1.5 0 011.5 1.5v7A1.5 1.5 0 0118 20.5H6A1.5 1.5 0 014.5 19v-7A1.5 1.5 0 016 10.5z"
                      />
                    </svg>
                  </div>

                  <input
                    type="password"
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                    }}
                    placeholder="Enter password"
                    className="w-full pl-12 pr-4 py-3.5 text-base bg-slate-50 border-2 border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-red-300 focus:ring-4 focus:ring-red-100 transition-colors duration-200"
                  />
                </div>
              </div>

              {/* Login Button */}
              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-blue-300 hover:bg-blue-400 active:bg-blue-400 text-blue-950 font-extrabold shadow-lg shadow-blue-300/30 hover:shadow-blue-300/50 transition-colors duration-200 flex items-center justify-center gap-2"
              >
                <span>Sign In</span>

                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3"
                  />
                </svg>
              </button>
            </form>

            {/* Account Info */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              {role === "cashier" && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-xs font-semibold text-blue-600">
                      Staff Demo
                    </span>

                    <span className="text-xs text-slate-600">
                      Cashier / Cashier@123
                    </span>
                  </div>
                </div>
              )}

              {role === "admin" && (
                <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-3">
                  <div className="flex justify-between items-center gap-3">
                    <span className="text-xs font-semibold text-red-600">
                      Admin Demo
                    </span>

                    <span className="text-xs text-slate-600">
                      Admin / Admin@123
                    </span>
                  </div>
                </div>
              )}

              {role === "customer" && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl px-4 py-3 text-center">
                  <p className="text-xs font-semibold text-yellow-700">
                    Guest access is available without an account.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="bg-slate-50 border-t border-slate-200 px-7 py-4 text-center">
            <p className="text-xs text-slate-400">
              Point of Sale Management System
            </p>
          </div>
        </div>

        {/* Bottom */}
        <div className="flex justify-center items-center gap-2 pt-6">
          <span className="w-2 h-2 rounded-full bg-blue-300" />
          <span className="w-2 h-2 rounded-full bg-yellow-300" />
          <span className="w-2 h-2 rounded-full bg-red-300" />
        </div>
      </div>
    </div>
  );
}
