"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Plus, User as UserIcon } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const LANDING_LINKS = [
  { href: "#process", num: "01", label: "Process" },
  { href: "#modules", num: "02", label: "Modules" },
  { href: "#typologies", num: "03", label: "Typologies" },
  { href: "#compare", num: "04", label: "Feasibility" },
];

export function Navbar({ variant = "workspace" }: { variant?: "hero" | "workspace" }) {
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      if (variant === "hero") {
        const heroEl = document.getElementById("process");
        const threshold = heroEl ? Math.max(80, heroEl.offsetHeight - 100) : 48;
        setScrolled(window.scrollY > threshold);
      } else {
        setScrolled(window.scrollY > 48);
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [variant]);

  const isHeroTop = variant === "hero" && !scrolled;

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isHeroTop
          ? "bg-transparent border-b border-transparent text-[#F4F1EB]"
          : "bg-[#EFECE6]/92 backdrop-blur-md border-b border-[#1C1B19]/12 text-[#1C1B19]"
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-8 gap-4">
        {/* Wordmark */}
        <Link href="/" className="flex items-center gap-3 shrink-0 group">
          <span
            className="font-display text-sm sm:text-base font-bold tracking-[0.04em] uppercase"
          >
            FORMSTEAD
          </span>
          <span
            className={`hidden sm:inline-block h-3.5 w-px ${
              isHeroTop ? "bg-[#F4F1EB]/35" : "bg-[#1C1B19]/25"
            }`}
            aria-hidden="true"
          />
          <span
            className={`hidden sm:inline font-mono text-[10px] uppercase tracking-[0.14em] ${
              isHeroTop ? "text-[#F4F1EB]/75" : "text-[#605D57]"
            }`}
          >
            Concept Studio
          </span>
        </Link>

        {/* Center Navigation */}
        {variant === "hero" ? (
          <nav className="hidden lg:flex items-center gap-8" aria-label="Primary">
            {LANDING_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                className={`font-mono text-[10px] uppercase tracking-[0.14em] transition-colors inline-flex items-center gap-1.5 ${
                  isHeroTop
                    ? "text-[#F4F1EB]/80 hover:text-[#D9A86C]"
                    : "text-[#605D57] hover:text-[#1B4332]"
                }`}
              >
                <span className={isHeroTop ? "text-[#D9A86C]" : "text-[#1B4332]/70"}>
                  {item.num}
                </span>
                {item.label}
              </a>
            ))}
          </nav>
        ) : (
          user && (
            <nav className="hidden md:flex items-center gap-6" aria-label="Workspace">
              {[
                { href: "/dashboard", num: "01", label: "Dashboard" },
                { href: "/projects", num: "02", label: "Projects" },
                { href: "/settings", num: "03", label: "Settings" },
              ].map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href === "/projects" && pathname.startsWith("/projects/") && pathname !== "/projects/new");
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`font-mono text-[10px] uppercase tracking-[0.14em] pb-0.5 border-b transition-colors inline-flex items-center gap-1.5 ${
                      active
                        ? "border-[#1B4332] text-[#1C1B19] font-medium"
                        : "border-transparent text-[#605D57] hover:text-[#1C1B19]"
                    }`}
                  >
                    <span className="text-[#1B4332]/75">{item.num}</span>
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          )
        )}

        {/* Right Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <>
              {variant === "hero" && (
                <Link
                  href="/dashboard"
                  className={`hidden sm:inline-flex font-mono text-[10px] uppercase tracking-[0.14em] transition-colors ${
                    isHeroTop
                      ? "text-[#F4F1EB]/85 hover:text-[#D9A86C]"
                      : "text-[#605D57] hover:text-[#1C1B19]"
                  }`}
                >
                  Dashboard
                </Link>
              )}
              <Link
                href="/projects/new"
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-all border ${
                  isHeroTop
                    ? "bg-[#F4F1EB] text-[#1B1E21] border-[#F4F1EB] hover:bg-[#D9A86C] hover:border-[#D9A86C]"
                    : "bg-[#1B4332] text-[#F4F1EB] border-[#1B4332] hover:bg-[#245741]"
                }`}
              >
                <Plus className="h-3 w-3" aria-hidden="true" />
                New Project
              </Link>
              {variant === "workspace" && (
                <>
                  <Link
                    href="/settings"
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#1C1B19]/15 px-3 py-1.5 font-mono text-[10px] text-[#1C1B19] hover:border-[#1B4332] transition-colors max-w-[140px]"
                  >
                    <UserIcon className="h-3 w-3 text-[#1B4332] shrink-0" aria-hidden="true" />
                    <span className="truncate">{user.full_name}</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    aria-label="Sign out"
                    title="Sign out"
                    className="rounded-full p-2 text-[#605D57] hover:text-[#1C1B19] hover:bg-[#1C1B19]/5 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={`font-mono text-[10px] uppercase tracking-[0.14em] px-2 py-1 transition-colors ${
                  isHeroTop
                    ? "text-[#F4F1EB]/85 hover:text-[#D9A86C]"
                    : "text-[#605D57] hover:text-[#1C1B19]"
                }`}
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className={`inline-flex items-center rounded-full px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] transition-all border ${
                  isHeroTop
                    ? "bg-[#F4F1EB] text-[#1B1E21] border-[#F4F1EB] hover:bg-[#D9A86C] hover:border-[#D9A86C]"
                    : "bg-[#1B4332] text-[#F4F1EB] border-[#1B4332] hover:bg-[#245741]"
                }`}
              >
                Start a Project
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
