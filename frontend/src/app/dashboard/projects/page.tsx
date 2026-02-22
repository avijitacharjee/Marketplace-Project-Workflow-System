"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Calendar, DollarSign } from "lucide-react";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import Spinner from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import type { Project, ProjectListResponse, ProjectStatus } from "@/lib/types";

const statusFilters: { label: string; value: ProjectStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Open", value: "open" },
  { label: "Assigned", value: "assigned" },
  { label: "In Progress", value: "in_progress" },
  { label: "Completed", value: "completed" },
];

export default function ProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<Project[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ProjectStatus | "all">("all");

  const fetchProjects = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter !== "all") params.set("status", filter);
      params.set("limit", "50");

      const url =
        user?.role === "buyer"
          ? `/projects/my?${params}`
          : `/projects?${params}`;

      const { data } = await api.get<ProjectListResponse>(url);
      setProjects(data.projects);
      setTotal(data.total);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [filter, user]);

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects]);

  return (
    <div>
      <PageHeader
        title={user?.role === "buyer" ? "My Projects" : "Projects"}
        description={`${total} project${total !== 1 ? "s" : ""}`}
        action={
          user?.role === "buyer" ? (
            <Link href="/dashboard/projects/create">
              <Button>
                <Plus className="h-4 w-4" />
                New Project
              </Button>
            </Link>
          ) : undefined
        }
      />

      {/* Filters */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {statusFilters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors cursor-pointer ${
              filter === f.value
                ? "bg-primary text-white"
                : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects found"
          description={
            user?.role === "buyer"
              ? "Create your first project to get started"
              : "No projects match the current filter"
          }
          action={
            user?.role === "buyer" ? (
              <Link href="/dashboard/projects/create">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create Project
                </Button>
              </Link>
            ) : undefined
          }
        />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
          >
            {projects.map((project) => (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
              >
                <Card hover className="h-full cursor-pointer">
                  <div className="flex items-start justify-between mb-3">
                    <h3 className="font-semibold text-gray-900 line-clamp-1">
                      {project.title}
                    </h3>
                    <StatusBadge status={project.status} />
                  </div>
                  <p className="text-sm text-gray-500 line-clamp-2 mb-4">
                    {project.description}
                  </p>
                  <div className="flex items-center gap-4 text-xs text-gray-400">
                    {project.budget && (
                      <span className="flex items-center gap-1">
                        <DollarSign className="h-3.5 w-3.5" />
                        {project.budget.toLocaleString()}
                      </span>
                    )}
                    {project.deadline && (
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {format(new Date(project.deadline), "MMM d, yyyy")}
                      </span>
                    )}
                  </div>
                </Card>
              </Link>
            ))}
          </motion.div>
        </AnimatePresence>
      )}
    </div>
  );
}
