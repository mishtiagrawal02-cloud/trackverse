import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import type { Application, ApplicationCreate } from "../types";
import { useToast } from "./useToast";

export function useApplications() {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const load = useCallback(async () => {
    try {
      const data = await api.listApplications();
      setApps(data);
    } catch {
      toast("Backend not reachable — is uvicorn running?", "error");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === "visible") load();
    }, 3000);
    return () => clearInterval(id);
  }, [load]);

  const addApp = useCallback(async (payload: ApplicationCreate) => {
    try {
      await api.createApplication(payload);
      toast(`Captured — ${payload.name}`, "success");
      load();
    } catch {
      toast("Failed to save", "error");
    }
  }, [load, toast]);

  const updateStatus = useCallback(async (id: number, status: Application["status"]) => {
    try {
      await api.updateApplication(id, { status });
      toast(`Status → ${status}`, "info");
      load();
    } catch {
      toast("Update failed", "error");
    }
  }, [load, toast]);

  const remove = useCallback(async (id: number) => {
    try {
      await api.deleteApplication(id);
      toast("Removed", "warn");
      load();
    } catch {
      toast("Delete failed", "error");
    }
  }, [load, toast]);

  const syncGmail = useCallback(async () => {
    toast("Syncing Gmail…", "info");
    try {
      const r = await api.gmailSync();
      toast(`Synced — ${r.applications_updated} statuses updated, ${r.calendar_events_created} academic dates found`, "success");
      load();
    } catch {
      toast("Gmail sync failed — connect first", "error");
    }
  }, [load, toast]);

  return { apps, loading, addApp, updateStatus, remove, syncGmail };
}
