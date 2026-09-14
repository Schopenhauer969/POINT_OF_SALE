import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

function Main() {
  const role = localStorage.getItem("app_user_role");
  const isGuest = role === "customer";

  return (
    <div className="flex w-screen h-screen overflow-hidden">
      {!isGuest && <Sidebar />}

      <div className="flex-1 min-w-0 w-full h-screen overflow-hidden">
        {/* Pass isGuest down via outlet context */}
        <Outlet context={{ isGuest }} />
      </div>
    </div>
  );
}

export default Main;
