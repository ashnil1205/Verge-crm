
"use client";

import { usePathname } from "next/navigation";
import Sidebar from "./sidebar";

export default function AppShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const publicPages = ["/", "/test-connection"];
  const isPublicPage = publicPages.includes(pathname);

  if (isPublicPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      <Sidebar />

      <div className="min-w-0 md:ml-64">
        {children}
      </div>
    </div>
  );
}
