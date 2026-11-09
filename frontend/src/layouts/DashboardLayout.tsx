import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { MyNavbar } from '../Pages/platform/navigation/navbar';
import { MySidebare } from '../Pages/platform/navigation/sidebare';

export function DashboardLayout() {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  return (
    <>
      <MyNavbar onToggleSidebar={() => setIsSidebarCollapsed((prev) => !prev)} />
      <MySidebare
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((prev) => !prev)}
      />
      <main className="relative pt-topbar-height min-h-screen w-full px-gutter-desktop pb-space-2xl bg-bg-main">
        <div className="flex flex-col w-full">
          <div className="flex flex-col gap-space-xl"></div>
          <div
            className={`transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'pl-[72px]' : 'pl-sidebar-width'
              }`}
          >
            <Outlet />
          </div>
        </div>
      </main>
    </>
  );
}

