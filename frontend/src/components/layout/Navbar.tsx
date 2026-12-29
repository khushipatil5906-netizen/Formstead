"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Compass, FolderKanban, LayoutDashboard, LogOut, Plus, Settings, User as UserIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/Primitives";

export function Navbar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2E6E1] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md bg-[#143D2B] text-white">
              <Compass className="h-4 w-4" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="text-sm font-semibold tracking-tight text-[#143D2B]">FORMSTEAD</span>
              <span className="text-[10px] font-medium tracking-wider text-[#5B6470] uppercase">
                Concept &amp; Feasibility Studio
              </span>
            </div>
          </Link>

          {user && (
            <nav className="hidden md:flex items-center gap-1">
              <Link
                href="/dashboard"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  pathname === "/dashboard"
                    ? "bg-[#EEF3EF] text-[#143D2B]"
                    : "text-[#4B5563] hover:bg-[#F4F6F4]"
                }`}
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                Dashboard
              </Link>
              <Link
                href="/projects"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  pathname === "/projects"
                    ? "bg-[#EEF3EF] text-[#143D2B]"
                    : "text-[#4B5563] hover:bg-[#F4F6F4]"
                }`}
              >
                <FolderKanban className="h-3.5 w-3.5" />
                Saved Projects
              </Link>
              <Link
                href="/settings"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  pathname === "/settings"
                    ? "bg-[#EEF3EF] text-[#143D2B]"
                    : "text-[#4B5563] hover:bg-[#F4F6F4]"
                }`}
              >
                <Settings className="h-3.5 w-3.5" />
                Profile &amp; Settings
              </Link>
            </nav>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          {user ? (
            <>
              <Link href="/projects/new">
                <Button size="sm" variant="primary">
                  <Plus className="h-3.5 w-3.5" />
                  New Project
                </Button>
              </Link>
              <Link
                href="/settings"
                className="hidden sm:flex items-center gap-1.5 rounded-md border border-[#E2E6E1] bg-[#F8F9F7] px-2.5 py-1.5 text-xs text-[#374151] hover:bg-[#EEF1ED]"
              >
                <UserIcon className="h-3.5 w-3.5 text-[#143D2B]" />
                <span>{user.full_name}</span>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="rounded-md p-1.5 text-[#5B6470] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button size="sm" variant="outline">
                  Log in
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm" variant="primary">
                  Start Your Project
                </Button>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
