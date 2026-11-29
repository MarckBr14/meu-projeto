import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";

export default function AppLayout() {
  return (
    <div className="app-layout">
      <Sidebar />

      <div className="app-content">
        <DashboardHeader />
        <main className="app-main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}