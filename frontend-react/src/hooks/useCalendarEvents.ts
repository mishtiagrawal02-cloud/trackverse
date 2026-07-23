import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { CalendarEvent, CalendarEventCreate } from "../types";
import { useToast } from "./useToast";

export function useCalendarEvents() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const { toast } = useToast();

  const load = useCallback(async () => {
    try {
      const data = await api.listEvents();
      setEvents(data);
    } catch {
      toast("Backend not reachable", "error");
    }
  }, [toast]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 5000);
    return () => clearInterval(id);
  }, [load]);

  const addEvent = useCallback(async (payload: CalendarEventCreate) => {
    try {
      await api.createEvent(payload);
      toast("Event added", "success");
      load();
    } catch {
      toast("Failed to add event", "error");
    }
  }, [load, toast]);

  const removeEvent = useCallback(async (id: number) => {
    try {
      await api.deleteEvent(id);
      toast("Removed", "warn");
      load();
    } catch {
      toast("Delete failed", "error");
    }
  }, [load, toast]);

  const syncGmail = useCallback(async () => {
    toast("Scanning inbox for academic dates…", "info");
    try {
      const r = await api.gmailSync();
      toast(`Found ${r.calendar_events_created} academic dates, updated ${r.applications_updated} statuses`, "success");
      load();
    } catch {
      toast("Sync failed — connect Gmail first", "error");
    }
  }, [load, toast]);

  return { events, addEvent, removeEvent, syncGmail };
}
