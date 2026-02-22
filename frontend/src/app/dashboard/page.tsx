"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  FolderKanban,
  Users,
  ClipboardList,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import Card from "@/components/ui/Card";
import PageHeader from "@/components/layout/PageHeader";
import Spinner from "@/components/ui/Spinner";
import type { ProjectListResponse, UserListResponse } from "@/lib/types";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08 } },
};
const item = {
  hidden: { opacity: 0, y: 15 },
  show: { opacity: 1, y: 0 },
};

export default function DashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<{ label: string; value: number; icon: React.ReactNode; color: string }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      try {
        if (user.role === "admin") {
          const [projRes, userRes] = await Promise.all([
            api.get<ProjectListResponse>("/projects?limit=1"),
            api.get<UserListResponse>("/users?limit=1"),
          ]);
          setStats([
            { label: "Total Projects", value: projRes.data.total, icon: <FolderKanban className="h-6 w-6" />, color: "text-blue-600 bg-blue-50" },
            { label: "Total Users", value: userRes.data.total, icon: <Users className="h-6 w-6" />, color: "text-purple-600 bg-purple-50" },
          ]);
        } else if (user.role === "buyer") {
          const [allRes, myRes] = await Promise.all([
            api.get<ProjectListResponse>("/projects?limit=1"),
            api.get<ProjectListResponse>("/projects/my?limit=1"),
          ]);
          setStats([
            { label: "My Projects", value: myRes.data.total, icon: <FolderKanban className="h-6 w-6" />, color: "text-blue-600 bg-blue-50" },
            { label: "All Projects", value: allRes.data.total, icon: <ClipboardList className="h-6 w-6" />, color: "text-indigo-600 bg-indigo-50" },
          ]);
        } else {
          const [openRes, allRes] = await Promise.all([
            api.get<ProjectListResponse>("/projects?status=open&limit=1"),
            api.get<ProjectListResponse>("/projects?limit=1"),
          ]);
          setStats([
            { label: "Open Projects", value: openRes.data.total, icon: <FolderKanban className="h-6 w-6" />, color: "text-emerald-600 bg-emerald-50" },
            { label: "All Projects", value: allRes.data.total, icon: <TrendingUp className="h-6 w-6" />, color: "text-blue-600 bg-blue-50" },
          ]);
        }
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (!user) return null;

  const greeting = `Welcome, ${user.full_name}`;
  const roleLabel = user.role.charAt(0).toUpperCase() + user.role.slice(1);

  return (
    <div>
      <PageHeader
        title={greeting}
        description={`You are signed in as ${roleLabel}`}
      />

      {loading ? (
        <Spinner />
      ) : (
        <motion.div
          variants={container}
          initial="hidden"
          animate="show"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        >
          {stats.map((s) => (
            <motion.div key={s.label} variants={item}>
              <Card>
                <div className="flex items-center gap-4">
                  <div className={`rounded-xl p-3 ${s.color}`}>{s.icon}</div>
                  <div>
                    <p className="text-sm text-gray-500">{s.label}</p>
                    <p className="text-2xl font-bold text-gray-900">{s.value}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}

          <motion.div variants={item}>
            <Link href="/dashboard/projects">
              <Card hover className="flex items-center justify-between cursor-pointer">
                <div>
                  <p className="font-medium text-gray-900">
                    {user.role === "buyer" ? "Manage Projects" : "Browse Projects"}
                  </p>
                  <p className="text-sm text-gray-500 mt-1">
                    {user.role === "buyer"
                      ? "Create and manage your projects"
                      : "Find projects to work on"}
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400" />
              </Card>
            </Link>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
