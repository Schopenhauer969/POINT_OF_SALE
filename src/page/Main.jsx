import React from "react";
import { Outlet } from "react-router-dom";
import Sidebar from "../components/Sidebar";

function Main() {
  const role = localStorage.getItem("app_user_role");
  const isGuest = role === "customer";

  return (
    /* RESPONSIVE: on phones/tablets the Sidebar renders as a top bar
       (stacked above the page); from lg upward it is the fixed left
       column. h-dvh keeps the layout inside the visible screen even
       when the mobile browser's address bar is showing. */
    <div className="flex flex-col lg:flex-row w-full h-dvh overflow-hidden">
      {!isGuest && <Sidebar />}

      <div className="flex-1 min-w-0 min-h-0 w-full overflow-hidden">
        {/* Pass isGuest down via outlet context */}
        <Outlet context={{ isGuest }} />
      </div>
    </div>
  );
}

export default Main;
