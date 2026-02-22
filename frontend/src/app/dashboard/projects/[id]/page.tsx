"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import {
  ArrowLeft,
  Calendar,
  DollarSign,
  UserCircle,
  Send,
  Plus,
  Upload,
  CheckCircle,
  XCircle,
  FileArchive,
  MessageSquare,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import api from "@/lib/api";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import StatusBadge from "@/components/ui/StatusBadge";
import Spinner from "@/components/ui/Spinner";
import EmptyState from "@/components/ui/EmptyState";
import ProjectLifecycle from "@/components/ProjectLifecycle";
import type {
  ProjectDetail,
  ProjectRequest,
  RequestListResponse,
  Task,
  TaskListResponse,
  Submission,
  SubmissionListResponse,
} from "@/lib/types";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [requests, setRequests] = useState<ProjectRequest[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState<Submission | null>(null);

  // Task submissions cache
  const [taskSubmissions, setTaskSubmissions] = useState<Record<string, Submission[]>>({});

  const fetchProject = useCallback(async () => {
    try {
      const { data } = await api.get<ProjectDetail>(`/projects/${id}`);
      setProject(data);
    } catch {
      // ignore
    }
  }, [id]);

  const fetchRequests = useCallback(async () => {
    if (!project || !user || user.role !== "buyer" || project.buyer_id !== user.id) return;
    try {
      const { data } = await api.get<RequestListResponse>(`/projects/${id}/requests`);
      setRequests(data.requests);
    } catch {
      // ignore
    }
  }, [id, project, user]);

  const fetchTasks = useCallback(async () => {
    try {
      const { data } = await api.get<TaskListResponse>(`/projects/${id}/tasks`);
      setTasks(data.tasks);
    } catch {
      // ignore
    }
  }, [id]);

  const fetchSubmissions = useCallback(async (taskId: string) => {
    try {
      const { data } = await api.get<SubmissionListResponse>(
        `/projects/${id}/tasks/${taskId}/submissions`
      );
      setTaskSubmissions((prev) => ({ ...prev, [taskId]: data.submissions }));
    } catch {
      // ignore
    }
  }, [id]);

  useEffect(() => {
    fetchProject().finally(() => setLoading(false));
  }, [fetchProject]);

  useEffect(() => {
    if (project) {
      fetchRequests();
      fetchTasks();
    }
  }, [project, fetchRequests, fetchTasks]);

  useEffect(() => {
    tasks.forEach((t) => {
      if (t.status === "submitted" || t.status === "completed" || t.status === "rejected") {
        fetchSubmissions(t.id);
      }
    });
  }, [tasks, fetchSubmissions]);

  if (loading) return <Spinner />;
  if (!project || !user) return <EmptyState title="Project not found" />;

  const isBuyer = user.role === "buyer" && project.buyer_id === user.id;
  const isSolver =
    user.role === "solver" && project.assigned_solver_id === user.id;
  const canRequest =
    user.role === "solver" &&
    project.status === "open" &&
    project.assigned_solver_id === null;

  return (
    <div>
      <div className="mb-6">
        <Link
          href="/dashboard/projects"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to projects
        </Link>
      </div>

      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{project.title}</h1>
            <p className="text-sm text-gray-500 mt-1">
              Created by {project.buyer.full_name} &middot;{" "}
              {format(new Date(project.created_at), "MMM d, yyyy")}
            </p>
          </div>
          <StatusBadge status={project.status} />
        </div>

        {/* Lifecycle stepper */}
        <Card className="mb-6">
          <ProjectLifecycle status={project.status} />
        </Card>

        {/* Info row */}
        <div className="flex flex-wrap gap-6 text-sm text-gray-600">
          {project.budget && (
            <span className="flex items-center gap-1.5">
              <DollarSign className="h-4 w-4 text-gray-400" />
              Budget: ${project.budget.toLocaleString()}
            </span>
          )}
          {project.deadline && (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-gray-400" />
              Deadline: {format(new Date(project.deadline), "MMM d, yyyy")}
            </span>
          )}
          {project.assigned_solver && (
            <span className="flex items-center gap-1.5">
              <UserCircle className="h-4 w-4 text-gray-400" />
              Solver: {project.assigned_solver.full_name}
            </span>
          )}
        </div>
      </motion.div>

      {/* Description */}
      <Card className="mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-2">Description</h2>
        <p className="text-sm text-gray-600 whitespace-pre-wrap">{project.description}</p>
      </Card>

      {/* Solver: Request to work */}
      {canRequest && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Button onClick={() => setShowRequestModal(true)}>
            <Send className="h-4 w-4" />
            Request to Work on This
          </Button>
        </motion.div>
      )}

      {/* Buyer: Incoming requests */}
      {isBuyer && project.status === "open" && (
        <RequestsSection
          requests={requests}
          onAccept={async (reqId) => {
            await api.post(`/projects/${id}/requests/${reqId}/accept`);
            await fetchProject();
            await fetchRequests();
          }}
          onReject={async (reqId) => {
            await api.post(`/projects/${id}/requests/${reqId}/reject`);
            await fetchRequests();
          }}
        />
      )}

      {/* Tasks section */}
      {(project.status === "assigned" ||
        project.status === "in_progress" ||
        project.status === "completed") && (
        <TasksSection
          tasks={tasks}
          isSolver={isSolver}
          isBuyer={isBuyer}
          projectStatus={project.status}
          taskSubmissions={taskSubmissions}
          onAddTask={() => setShowTaskModal(true)}
          onStartTask={async (taskId) => {
            await api.patch(`/projects/${id}/tasks/${taskId}`, { status: "in_progress" });
            await fetchTasks();
            await fetchProject();
          }}
          onSubmitWork={(task) => {
            setSelectedTask(task);
            setShowSubmitModal(true);
          }}
          onReviewSubmission={(sub) => {
            setSelectedSubmission(sub);
            setShowReviewModal(true);
          }}
        />
      )}

      {/* Request Modal */}
      <RequestModal
        open={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        projectId={id}
        onSuccess={() => {
          setShowRequestModal(false);
          fetchRequests();
        }}
      />

      {/* Create Task Modal */}
      <TaskModal
        open={showTaskModal}
        onClose={() => setShowTaskModal(false)}
        projectId={id}
        onSuccess={() => {
          setShowTaskModal(false);
          fetchTasks();
          fetchProject();
        }}
      />

      {/* Submit Work Modal */}
      <SubmitModal
        open={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        projectId={id}
        task={selectedTask}
        onSuccess={() => {
          setShowSubmitModal(false);
          fetchTasks();
          if (selectedTask) fetchSubmissions(selectedTask.id);
        }}
      />

      {/* Review Modal */}
      <ReviewModal
        open={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        submission={selectedSubmission}
        onSuccess={() => {
          setShowReviewModal(false);
          fetchTasks();
          fetchProject();
          if (selectedSubmission) fetchSubmissions(selectedSubmission.task_id);
        }}
      />
    </div>
  );
}

/* --- Sub-components --- */

function RequestsSection({
  requests,
  onAccept,
  onReject,
}: {
  requests: ProjectRequest[];
  onAccept: (id: string) => Promise<void>;
  onReject: (id: string) => Promise<void>;
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const pending = requests.filter((r) => r.status === "pending");

  if (pending.length === 0) {
    return (
      <div className="mt-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Solver Requests</h2>
        <EmptyState title="No requests yet" description="Waiting for solvers to submit requests" />
      </div>
    );
  }

  return (
    <div className="mt-8">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        Solver Requests ({pending.length})
      </h2>
      <div className="space-y-3">
        <AnimatePresence>
          {pending.map((req) => (
            <motion.div
              key={req.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <Card>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-emerald-50 flex items-center justify-center text-sm font-semibold text-emerald-600">
                      {req.solver.full_name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{req.solver.full_name}</p>
                      <p className="text-sm text-gray-500">{req.solver.email}</p>
                      {req.message && (
                        <p className="text-sm text-gray-600 mt-1 flex items-start gap-1">
                          <MessageSquare className="h-3.5 w-3.5 mt-0.5 text-gray-400" />
                          {req.message}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="success"
                      size="sm"
                      loading={loadingId === `accept-${req.id}`}
                      onClick={async () => {
                        setLoadingId(`accept-${req.id}`);
                        await onAccept(req.id);
                        setLoadingId(null);
                      }}
                    >
                      <CheckCircle className="h-3.5 w-3.5" />
                      Accept
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      loading={loadingId === `reject-${req.id}`}
                      onClick={async () => {
                        setLoadingId(`reject-${req.id}`);
                        await onReject(req.id);
                        setLoadingId(null);
                      }}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function TasksSection({
  tasks,
  isSolver,
  isBuyer,
  projectStatus,
  taskSubmissions,
  onAddTask,
  onStartTask,
  onSubmitWork,
  onReviewSubmission,
}: {
  tasks: Task[];
  isSolver: boolean;
  isBuyer: boolean;
  projectStatus: string;
  taskSubmissions: Record<string, Submission[]>;
  onAddTask: () => void;
  onStartTask: (id: string) => Promise<void>;
  onSubmitWork: (task: Task) => void;
  onReviewSubmission: (sub: Submission) => void;
}) {
  const [startingId, setStartingId] = useState<string | null>(null);

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Tasks ({tasks.length})
        </h2>
        {isSolver && projectStatus !== "completed" && (
          <Button size="sm" onClick={onAddTask}>
            <Plus className="h-4 w-4" />
            Add Task
          </Button>
        )}
      </div>

      {tasks.length === 0 ? (
        <EmptyState
          title="No tasks yet"
          description={
            isSolver
              ? "Create tasks to break down the project work"
              : "The solver hasn't created tasks yet"
          }
        />
      ) : (
        <div className="space-y-3">
          <AnimatePresence>
            {tasks.map((task) => {
              const subs = taskSubmissions[task.id] || [];
              const pendingSub = subs.find((s) => s.status === "pending");

              return (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <Card>
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="font-medium text-gray-900">{task.title}</h3>
                        {task.description && (
                          <p className="text-sm text-gray-500 mt-1">
                            {task.description}
                          </p>
                        )}
                        {task.deadline && (
                          <p className="text-xs text-gray-400 mt-1 flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(task.deadline), "MMM d, yyyy")}
                          </p>
                        )}
                      </div>
                      <StatusBadge status={task.status} />
                    </div>

                    {/* Solver actions */}
                    {isSolver && (
                      <div className="flex gap-2 mt-3">
                        {(task.status === "todo" || task.status === "rejected") && (
                          <Button
                            size="sm"
                            variant="secondary"
                            loading={startingId === task.id}
                            onClick={async () => {
                              setStartingId(task.id);
                              await onStartTask(task.id);
                              setStartingId(null);
                            }}
                          >
                            Start Working
                          </Button>
                        )}
                        {(task.status === "in_progress" || task.status === "rejected") && (
                          <Button
                            size="sm"
                            onClick={() => onSubmitWork(task)}
                          >
                            <Upload className="h-3.5 w-3.5" />
                            Submit Work
                          </Button>
                        )}
                      </div>
                    )}

                    {/* Submissions list */}
                    {subs.length > 0 && (
                      <div className="mt-4 border-t border-gray-100 pt-3">
                        <p className="text-xs font-semibold text-gray-500 mb-2">
                          Submissions
                        </p>
                        {subs.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0"
                          >
                            <div className="flex items-center gap-2 text-sm">
                              <FileArchive className="h-4 w-4 text-gray-400" />
                              <span className="text-gray-700">{sub.file_name}</span>
                              <span className="text-xs text-gray-400">
                                ({(sub.file_size / 1024).toFixed(1)} KB)
                              </span>
                              <StatusBadge status={sub.status} />
                            </div>
                            {isBuyer && sub.status === "pending" && (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() => onReviewSubmission(sub)}
                              >
                                Review
                              </Button>
                            )}
                          </div>
                        ))}
                        {/* Show feedback for rejected */}
                        {subs.filter((s) => s.feedback).map((sub) => (
                          <p key={`fb-${sub.id}`} className="text-xs text-gray-500 mt-1">
                            Feedback: {sub.feedback}
                          </p>
                        ))}
                      </div>
                    )}
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* --- Modals --- */

function RequestModal({
  open,
  onClose,
  projectId,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onSuccess: () => void;
}) {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api.post(`/projects/${projectId}/requests`, {
        message: message || null,
      });
      setMessage("");
      onSuccess();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Failed to submit request";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Request to Work">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            Message (optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Tell the buyer why you're a good fit..."
          />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            <Send className="h-4 w-4" />
            Send Request
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function TaskModal({
  open,
  onClose,
  projectId,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  onSuccess: () => void;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const payload: Record<string, unknown> = { title };
      if (description) payload.description = description;
      if (deadline) payload.deadline = new Date(deadline).toISOString();

      await api.post(`/projects/${projectId}/tasks`, payload);
      setTitle("");
      setDescription("");
      setDeadline("");
      onSuccess();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Failed to create task";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create Task">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="taskTitle"
          label="Title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="E.g., Setup authentication module"
          required
        />
        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Task details..."
          />
        </div>
        <Input
          id="taskDeadline"
          label="Deadline (optional)"
          type="date"
          value={deadline}
          onChange={(e) => setDeadline(e.target.value)}
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading}>
            <Plus className="h-4 w-4" />
            Create Task
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function SubmitModal({
  open,
  onClose,
  projectId,
  task,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  projectId: string;
  task: Task | null;
  onSuccess: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !task) return;

    setLoading(true);
    setError("");
    setProgress(0);

    const formData = new FormData();
    formData.append("file", file);
    if (notes) formData.append("notes", notes);

    try {
      await api.post(
        `/projects/${projectId}/tasks/${task.id}/submissions`,
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (e) => {
            if (e.total) setProgress(Math.round((e.loaded / e.total) * 100));
          },
        }
      );
      setFile(null);
      setNotes("");
      setProgress(0);
      onSuccess();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Failed to submit work";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Submit Work — ${task?.title || ""}`}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            ZIP File
          </label>
          <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary/50 transition-colors">
            <input
              type="file"
              accept=".zip"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
              id="zipUpload"
            />
            <label htmlFor="zipUpload" className="cursor-pointer">
              <FileArchive className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600">
                {file ? file.name : "Click to select a ZIP file"}
              </p>
              {file && (
                <p className="text-xs text-gray-400 mt-1">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
              )}
            </label>
          </div>
        </div>

        {loading && progress > 0 && (
          <div className="w-full bg-gray-200 rounded-full h-2">
            <motion.div
              className="bg-primary h-2 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
            />
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            Notes (optional)
          </label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Any notes about this submission..."
          />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2 justify-end">
          <Button variant="secondary" type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={loading} disabled={!file}>
            <Upload className="h-4 w-4" />
            Upload
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ReviewModal({
  open,
  onClose,
  submission,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  submission: Submission | null;
  onSuccess: () => void;
}) {
  const [feedback, setFeedback] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleReview = async (status: "accepted" | "rejected") => {
    if (!submission) return;
    setLoading(true);
    setError("");
    try {
      await api.post(`/submissions/${submission.id}/review`, {
        status,
        feedback: feedback || null,
      });
      setFeedback("");
      onSuccess();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { detail?: string } } })?.response?.data
          ?.detail || "Review failed";
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Review Submission">
      <div className="space-y-4">
        {submission && (
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-700 flex items-center gap-2">
              <FileArchive className="h-4 w-4 text-gray-400" />
              {submission.file_name}
              <span className="text-xs text-gray-400">
                ({(submission.file_size / 1024).toFixed(1)} KB)
              </span>
            </p>
            {submission.notes && (
              <p className="text-sm text-gray-500 mt-2">
                Notes: {submission.notes}
              </p>
            )}
          </div>
        )}

        <div className="space-y-1">
          <label className="block text-sm font-medium text-gray-700">
            Feedback (optional)
          </label>
          <textarea
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            placeholder="Provide feedback to the solver..."
          />
        </div>
        {error && <p className="text-sm text-danger">{error}</p>}
        <div className="flex gap-2 justify-end">
          <Button
            variant="danger"
            loading={loading}
            onClick={() => handleReview("rejected")}
          >
            <XCircle className="h-4 w-4" />
            Reject
          </Button>
          <Button
            variant="success"
            loading={loading}
            onClick={() => handleReview("accepted")}
          >
            <CheckCircle className="h-4 w-4" />
            Accept
          </Button>
        </div>
      </div>
    </Modal>
  );
}
