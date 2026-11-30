import { Outlet } from "react-router-dom";

import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";

// ============================================
// LAYOUT PRINCIPAL DO FINITY
// ============================================

export default function AppLayout() {
  return (
    <div className="app-layout">
      <a
        href="#main-content"
        className="skip-link"
      >
        Ir para o conteúdo principal
      </a>

      <Sidebar />

      <div className="app-content">
        <DashboardHeader />

        <main
          id="main-content"
          className="app-main"
          tabIndex={-1}
        >
          <div className="app-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}