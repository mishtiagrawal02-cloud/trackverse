export type AppType = "Internship" | "Hackathon" | "Fellowship" | "Research" | "Competition" | "Other";
export type AppStatus = "Applied" | "Shortlisted" | "Selected" | "Rejected" | "Ghosted";
export type Platform = "LinkedIn" | "Unstop" | "Devfolio" | "Devpost" | "Internshala" | "Dare2Compete" | "Other";
export type EventType = "application_deadline" | "academic_exam" | "academic_submission" | "manual";

export interface Student {
  id: number;
  email: string;
  name: string | null;
  college: string | null;
  major: string | null;
  graduation_year: number | null;
  linkedin_url: string | null;
  github_url: string | null;
  portfolio_url: string | null;
  bio: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Application {
  id: number;
  student_id: number;
  name: string;
  organization: string;
  role: string | null;
  type: AppType;
  platform: Platform;
  status: AppStatus;
  url: string | null;
  deadline: string | null;
  final_outcome: string | null;
  applied_at: string;
  status_updated_at: string;
}

export interface ApplicationCreate {
  name: string;
  organization: string;
  role?: string;
  type?: AppType;
  platform?: Platform;
  status?: AppStatus;
  deadline?: string | null;
}

export interface CalendarEvent {
  id: number;
  student_id: number;
  title: string;
  event_type: EventType;
  event_date: string;
  source: string;
  notes: string | null;
  application_id: number | null;
}

export interface StudentUpdate {
  name?: string;
  college?: string;
  major?: string;
  graduation_year?: number;
  linkedin_url?: string;
  github_url?: string;
  portfolio_url?: string;
  bio?: string;
  avatar_url?: string;
}

export interface CalendarEventCreate {
  title: string;
  event_type: EventType;
  event_date: string;
  source?: string;
}

export interface GmailSyncResult {
  processed: number;
  applications_updated: number;
  calendar_events_created: number;
}

export type ToastType = "success" | "error" | "info" | "warn";
export interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}
