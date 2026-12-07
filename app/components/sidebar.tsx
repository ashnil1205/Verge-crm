
"use client";

import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-client";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: "◫" },
  { name: "Clients", href: "/clients", icon: "◈" },
  { name: "Projects", href: "/projects", icon: "▣" },
  { name: "Calendar", href: "/calendar", icon: "▦" },
  { name: "Finances", href: "/finances", icon: "₹" },
  { name: "Reports", href: "/reports", icon: "▤" },
  { name: "Content Posts", href: "/content", icon: "✳" },
  { name: "Follow-ups", href: "/followups", icon: "↗" },
];

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-b border-white/10 bg-[#101010] p-6 md:fixed md:inset-y-0 md:left-0 md:w-64 md:border-b-0 md:border-r">
      <a href="/dashboard" className="text-4xl font-black tracking-tighter">
        VERGE<span className="text-[#D8FF43]">.</span>
      </a>

      <p className="mb-10 mt-2 text-[10px] uppercase tracking-[0.3em] text-gray-500">
        Internal Workspace
      </p>

      <p className="mb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-600">
        Workspace
      </p>

      <nav className="flex gap-2 overflow-x-auto md:flex-col">
        {navigation.map((item) => {
          const active = pathname === item.href ||
            pathname.startsWith(item.href + "/");

          return (
            <a
              key={item.href}
              href={item.href}
              className={`shrink-0 rounded-xl px-4 py-3 text-sm transition ${
                active
                  ? "bg-[#D8FF43] font-bold text-black"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              {item.icon} &nbsp; {item.name}
            </a>
          );
        })}
      </nav>

      <div className="mt-auto hidden border-t border-white/10 pt-5 md:block">
        <button
          onClick={handleLogout}
          className="w-full rounded-xl border border-white/10 px-4 py-3 text-left text-sm text-gray-400 transition hover:border-red-500/50 hover:text-red-400"
        >
          ↗ &nbsp; Sign Out
        </button>
      </div>
    </aside>
  );
}
