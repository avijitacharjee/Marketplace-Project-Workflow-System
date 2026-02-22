"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import clsx from "clsx";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  UserCircle,
  LogOut,
  ShieldCheck,
  ShoppingCart,
  Wrench,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import type { UserRole } from "@/lib/types";

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: <LayoutDashboard className="h-5 w-5" />,
    roles: ["admin", "buyer", "solver"],
  },
  {
    label: "Projects",
    href: "/dashboard/projects",
    icon: <FolderKanban className="h-5 w-5" />,
    roles: ["admin", "buyer", "solver"],
  },
  {
    label: "Users",
    href: "/dashboard/users",
    icon: <Users className="h-5 w-5" />,
    roles: ["admin"],
  },
  {
    label: "My Profile",
    href: "/dashboard/profile",
    icon: <UserCircle className="h-5 w-5" />,
    roles: ["solver"],
  },
];

const roleIcons: Record<UserRole, React.ReactNode> = {
  admin: <ShieldCheck className="h-4 w-4" />,
  buyer: <ShoppingCart className="h-4 w-4" />,
  solver: <Wrench className="h-4 w-4" />,
};

const roleColors: Record<UserRole, string> = {
  admin: "bg-purple-100 text-purple-700",
  buyer: "bg-blue-100 text-blue-700",
  solver: "bg-emerald-100 text-emerald-700",
};

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  if (!user) return null;

  const filteredNav = navItems.filter((item) =>
    item.roles.includes(user.role)
  );

  return (
    <motion.aside
      initial={{ x: -20, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      className="fixed left-0 top-0 bottom-0 z-40 flex w-64 flex-col border-r border-gray-200 bg-white"
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-gray-100">
        <div className="h-8 w-8 rounded-lg bg-primary flex items-center justify-center">
          <FolderKanban className="h-5 w-5 text-white" />
        </div>
        <span className="font-bold text-gray-900">Marketplace</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {filteredNav.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);

          return (
            <Link key={item.href} href={item.href}>
              <motion.div
                whileHover={{ x: 2 }}
                className={clsx(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-light text-primary"
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                )}
              >
                {item.icon}
                {item.label}
                {isActive && (
                  <motion.div
                    layoutId="activeTab"
                    className="ml-auto h-1.5 w-1.5 rounded-full bg-primary"
                  />
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>

      {/* User section */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="h-9 w-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-600">
            {user.full_name.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {user.full_name}
            </p>
            <div
              className={clsx(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                roleColors[user.role]
              )}
            >
              {roleIcons[user.role]}
              {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-50 hover:text-gray-700 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </motion.aside>
  );
}
