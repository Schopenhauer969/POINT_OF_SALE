import React from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";

import { AppDataProvider } from "./context/AppDataContext";
import AuthApp from "./auth/AuthApp";

import Main from "./page/Main";
import Dashboard from "./components/Dashboard";
import PointOfSale from "./components/PointOfSale";
import Orders from "./components/Orders";
import MenuManagement from "./components/MenuManagement";

import InventoryReports from "./components/InvetoryReports";

/* =========================
   LOGIN PROTECTION
========================= */

const ProtectedLayout = () => {
  const session = localStorage.getItem("app_active_session");
  const role = localStorage.getItem("app_user_role");

  if (!session || !role) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
};

/* =========================
   ADMIN ONLY
========================= */

const AdminRoute = () => {
  const role = localStorage.getItem("app_user_role");

  if (role !== "admin") {
    return <Navigate to="/pos" replace />;
  }

  return <Outlet />;
};

/* =========================
   APP
========================= */

function App() {
  return (
    <AppDataProvider>
      <Routes>
        {/* =========================
            LOGIN
        ========================= */}
        <Route path="/login" element={<AuthApp />} />

        {/* =========================
            DEFAULT
        ========================= */}
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* =========================
            PROTECTED AREA
        ========================= */}
        <Route element={<ProtectedLayout />}>
          <Route element={<Main />}>
            {/* =====================
                ADMIN ONLY
            ===================== */}
            <Route element={<AdminRoute />}>
              <Route path="/dashboard" element={<Dashboard />} />

              <Route path="/menu" element={<MenuManagement />} />
            </Route>

            {/* =====================
                STAFF + ADMIN
            ===================== */}

            <Route path="/pos" element={<PointOfSale />} />

            <Route path="/orders" element={<Orders />} />

            <Route path="/inventory" element={<InventoryReports />} />
          </Route>
        </Route>

        {/* =========================
            404
        ========================= */}
        <Route
          path="*"
          element={<div className="p-10">404 - Page Not Found</div>}
        />
      </Routes>
    </AppDataProvider>
  );
}

export default App;
