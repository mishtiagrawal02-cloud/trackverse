/*
 * Settings page — fixes Bug 5 (localhost hardcoding) at the UI level.
 * Any user can point their extension at a deployed backend instead of
 * the developer's local machine.
 */
const DEFAULT_API_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", async () => {
  const { apiUrl } = await chrome.storage.sync.get("apiUrl");
  document.getElementById("apiUrl").value = apiUrl || DEFAULT_API_URL;
});

document.getElementById("save").addEventListener("click", async () => {
  const url = document.getElementById("apiUrl").value.trim().replace(/\/$/, "");
  await chrome.storage.sync.set({ apiUrl: url });
  const status = document.getElementById("status");
  status.textContent = "Saved.";
  setTimeout(() => (status.textContent = ""), 2000);
});
