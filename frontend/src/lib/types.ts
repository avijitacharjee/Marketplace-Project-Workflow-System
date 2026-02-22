// --- Enums ---
export type UserRole = "admin" | "buyer" | "solver";
export type ProjectStatus = "open" | "assigned" | "in_progress" | "completed";
export type RequestStatus = "pending" | "accepted" | "rejected";
export type TaskStatus = "todo" | "in_progress" | "submitted" | "completed" | "rejected";
export type SubmissionStatus = "pending" | "accepted" | "rejected";

// --- User ---
export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  bio: string | null;
  skills: string | null;
  portfolio_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  users: User[];
  total: number;
}

// --- Auth ---
export interface Token {
  access_token: string;
  token_type: string;
}

// --- Project ---
export interface Project {
  id: string;
  title: string;
  description: string;
  budget: number | null;
  deadline: string | null;
  status: ProjectStatus;
  buyer_id: string;
  assigned_solver_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectDetail extends Project {
  buyer: User;
  assigned_solver: User | null;
}

export interface ProjectListResponse {
  projects: Project[];
  total: number;
}

// --- Request ---
export interface ProjectRequest {
  id: string;
  project_id: string;
  solver_id: string;
  message: string | null;
  status: RequestStatus;
  created_at: string;
  solver: User;
}

export interface RequestListResponse {
  requests: ProjectRequest[];
  total: number;
}

// --- Task ---
export interface Task {
  id: string;
  project_id: string;
  title: string;
  description: string | null;
  deadline: string | null;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  tasks: Task[];
  total: number;
}

// --- Submission ---
export interface Submission {
  id: string;
  task_id: string;
  file_name: string;
  file_size: number;
  notes: string | null;
  status: SubmissionStatus;
  feedback: string | null;
  submitted_at: string;
  reviewed_at: string | null;
}

export interface SubmissionListResponse {
  submissions: Submission[];
  total: number;
}
