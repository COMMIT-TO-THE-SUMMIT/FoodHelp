"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu as MenuIcon, RotateCcw, X as XIcon, UserCog } from "lucide-react";
import { useDemo } from "@/context/DemoContext";
import NotificationBell from "./NotificationBell";

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);
  const {
    users,
    activeUser,
    role,
    switchRole,
    switchUser,
    resetDemo,
    resetting,
  } = useDemo();
  const pathname = usePathname();
  const router = useRouter();
  const isHome = pathname === "/";

  const handleRoleSwitch = (nextRole: "restaurant" | "ngo") => {
    switchRole(nextRole);
    if (
      nextRole === "restaurant" &&
      (pathname === "/ngodashboard" || pathname === "/mapview")
    ) {
      router.push("/restaurantdashboard");
    } else if (nextRole === "ngo" && pathname === "/restaurantdashboard") {
      router.push("/ngodashboard");
    }
  };

  return (
    <header
      className={`no-print print:hidden fixed top-0 left-0 z-40 w-full flex items-center justify-between px-4 sm:px-6 lg:px-12 py-2.5 text-white ${
        isHome ? "bg-blue-950/55" : "bg-blue-950/95"
      } backdrop-blur-md transition-all duration-300`}
    >
      {/* Logo */}
      <Link href="/" className="flex items-center gap-2 shrink-0">
        <img
          src="/assets/logo.png"
          alt="FoodHelp Logo"
          className="h-10 sm:h-11 w-auto object-contain"
        />
        <span className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Food<span className="text-[#ccff33] font-bold">H</span>elp
        </span>
      </Link>

      {/* Navigation Links */}
      <nav
        className={`max-lg:fixed max-lg:top-0 max-lg:left-0 max-lg:z-50 flex flex-col lg:flex-row items-center max-lg:justify-center gap-5 lg:gap-6 lg:px-6 py-2.5 max-lg:h-screen lg:rounded-full backdrop-blur-3xl bg-black/90 lg:bg-white/10 lg:border border-gray-300/20 overflow-hidden transition-[width] duration-300 ${
          isOpen ? "max-lg:w-full" : "max-lg:w-0"
        }`}
      >
        <XIcon
          className="lg:hidden absolute top-6 right-6 w-8 h-8 cursor-pointer"
          onClick={() => setIsOpen(false)}
        />
        <Link
          href="/"
          onClick={() => setIsOpen(false)}
          className={`text-sm font-medium hover:text-[#ccff33] transition ${
            pathname === "/" ? "text-[#ccff33]" : ""
          }`}
        >
          Home
        </Link>
        <Link
          href="/restaurantdashboard"
          onClick={() => setIsOpen(false)}
          className={`text-sm font-medium hover:text-[#ccff33] transition ${
            pathname === "/restaurantdashboard" ? "text-[#ccff33]" : ""
          }`}
        >
          Restaurant Dashboard
        </Link>
        <Link
          href="/ngodashboard"
          onClick={() => setIsOpen(false)}
          className={`text-sm font-medium hover:text-[#ccff33] transition ${
            pathname === "/ngodashboard" ? "text-[#ccff33]" : ""
          }`}
        >
          NGO Dashboard
        </Link>
        <Link
          href="/mapview"
          onClick={() => setIsOpen(false)}
          className={`text-sm font-medium hover:text-[#ccff33] transition ${
            pathname === "/mapview" ? "text-[#ccff33]" : ""
          }`}
        >
          Mapview
        </Link>
        <Link
          href="/impact"
          onClick={() => setIsOpen(false)}
          className={`text-sm font-medium hover:text-[#ccff33] transition ${
            pathname === "/impact" ? "text-[#ccff33]" : ""
          }`}
        >
          Impact
        </Link>

        {/* Mobile Role Switcher & Reset inside drawer */}
        <div className="lg:hidden flex flex-col items-center gap-3 mt-4 pt-4 border-t border-white/20">
          <div className="flex rounded-full bg-white/10 p-1">
            <button
              type="button"
              onClick={() => {
                handleRoleSwitch("restaurant");
                setIsOpen(false);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                role === "restaurant"
                  ? "bg-[#ccff33] text-blue-950"
                  : "text-white"
              }`}
            >
              Restaurant
            </button>
            <button
              type="button"
              onClick={() => {
                handleRoleSwitch("ngo");
                setIsOpen(false);
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer transition ${
                role === "ngo" ? "bg-[#ccff33] text-blue-950" : "text-white"
              }`}
            >
              NGO
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              resetDemo();
              setIsOpen(false);
            }}
            disabled={resetting}
            className="flex items-center gap-1.5 text-xs bg-white/15 px-4 py-2 rounded-full cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {resetting ? "Resetting..." : "Reset Demo"}
          </button>
        </div>
      </nav>

      {/* Right Controls: Role Switcher, Reset, Notifications, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Desktop Role Switcher Pill */}
        <div className="hidden md:flex items-center bg-white/10 border border-white/20 rounded-full p-0.5">
          <button
            type="button"
            onClick={() => handleRoleSwitch("restaurant")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
              role === "restaurant"
                ? "bg-[#ccff33] text-blue-950 shadow"
                : "text-white/80 hover:text-white"
            }`}
          >
            Restaurant
          </button>
          <button
            type="button"
            onClick={() => handleRoleSwitch("ngo")}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
              role === "ngo"
                ? "bg-[#ccff33] text-blue-950 shadow"
                : "text-white/80 hover:text-white"
            }`}
          >
            NGO
          </button>
        </div>

        {/* Reset Demo Button */}
        <button
          type="button"
          onClick={resetDemo}
          disabled={resetting}
          title="Reset all demo data to initial state"
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-medium transition cursor-pointer disabled:opacity-50"
        >
          <RotateCcw
            className={`w-3.5 h-3.5 ${resetting ? "animate-spin" : ""}`}
          />
          <span className="hidden xl:inline">
            {resetting ? "Resetting..." : "Reset Demo"}
          </span>
        </button>

        {/* Notifications Bell */}
        <NotificationBell />

        {/* Active Demo Profile Menu */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-full p-0.5 hover:ring-2 hover:ring-[#ccff33] transition cursor-pointer"
            title={
              activeUser ? `${activeUser.name} (${activeUser.role})` : "Demo Profile"
            }
          >
            <img
              src={activeUser?.avatar_url || "/assets/upload_area.png"}
              alt={activeUser?.name || "Demo profile"}
              className="w-9 h-9 rounded-full object-cover bg-white/20"
            />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-12 w-64 bg-white text-gray-800 rounded-xl shadow-2xl border border-gray-200 p-3 z-50">
              <div className="pb-2 mb-2 border-b border-gray-100">
                <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-400">
                  Active Demo Persona
                </p>
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {activeUser?.name}
                </p>
                <p className="text-xs text-green-700 capitalize font-medium">
                  {activeUser?.role}
                </p>
              </div>

              <p className="text-[11px] uppercase tracking-wider font-semibold text-gray-400 mb-1.5">
                Switch Account
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto mb-2">
                {users.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      switchUser(u.id);
                      setMenuOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between cursor-pointer transition ${
                      u.id === activeUser?.id
                        ? "bg-lime-100 text-gray-900 font-semibold"
                        : "hover:bg-gray-100 text-gray-700"
                    }`}
                  >
                    <span className="truncate">{u.name}</span>
                    <span className="text-[10px] uppercase px-1.5 py-0.5 rounded bg-gray-200 text-gray-700 ml-2">
                      {u.role}
                    </span>
                  </button>
                ))}
              </div>

              <div className="border-t border-gray-100 pt-2">
                <Link
                  href="/updateprofile"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-700 hover:bg-gray-100 transition"
                >
                  <span>Edit Demo Profile</span>
                  <UserCog className="w-4 h-4" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <MenuIcon
          className="lg:hidden w-7 h-7 cursor-pointer ml-1"
          onClick={() => setIsOpen(true)}
        />
      </div>
    </header>
  );
}
