import type { Application, ApplicationCreate, CalendarEvent, CalendarEventCreate, GmailSyncResult, Student, StudentUpdate } from "./types";

const API_BASE = "http://127.0.0.1:8000";

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    throw new Error(`${options?.method ?? "GET"} ${path} failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  getStudent: () => request<Student>("/api/student/me"),
  updateStudent: (payload: StudentUpdate) =>
    request<Student>("/api/student/me", { method: "PATCH", body: JSON.stringify(payload) }),

  listApplications: () => request<Application[]>("/api/applications/"),
  createApplication: (payload: ApplicationCreate) =>
    request<Application>("/api/applications/", { method: "POST", body: JSON.stringify(payload) }),
  updateApplication: (id: number, payload: Partial<Application>) =>
    request<Application>(`/api/applications/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),
  deleteApplication: (id: number) =>
    request<{ message: string }>(`/api/applications/${id}`, { method: "DELETE" }),

  listEvents: () => request<CalendarEvent[]>("/api/calendar/events"),
  createEvent: (payload: CalendarEventCreate) =>
    request<CalendarEvent>("/api/calendar/events", { method: "POST", body: JSON.stringify(payload) }),
  deleteEvent: (id: number) =>
    request<{ message: string }>(`/api/calendar/events/${id}`, { method: "DELETE" }),

  gmailSync: () => request<GmailSyncResult>("/api/gmail/sync", { method: "POST" }),
};
