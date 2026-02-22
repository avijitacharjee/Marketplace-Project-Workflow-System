"use client";

import Badge from "./Badge";
import type { ProjectStatus, TaskStatus, RequestStatus, SubmissionStatus } from "@/lib/types";

type StatusType = ProjectStatus | TaskStatus | RequestStatus | SubmissionStatus;

const statusConfig: Record<string, { label: string; variant: "default" | "success" | "warning" | "danger" | "info" | "purple" }> = {
  open: { label: "Open", variant: "info" },
  assigned: { label: "Assigned", variant: "purple" },
  in_progress: { label: "In Progress", variant: "warning" },
  completed: { label: "Completed", variant: "success" },
  todo: { label: "To Do", variant: "default" },
  submitted: { label: "Submitted", variant: "info" },
  rejected: { label: "Rejected", variant: "danger" },
  pending: { label: "Pending", variant: "warning" },
  accepted: { label: "Accepted", variant: "success" },
};

export default function StatusBadge({ status }: { status: StatusType }) {
  const config = statusConfig[status] || { label: status, variant: "default" as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
