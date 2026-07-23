/*
 * TrackVerse background.js — MV3 service worker.
 *
 * Fixes baked in from the start (see PRD "Known Issues"):
 *   Bug 2 — SW lifecycle death: chrome.storage keepalive ping
 *   Bug 5 — localhost hardcoded: API URL now read from chrome.storage.sync,
 *           configurable via options.html, defaults to 127.0.0.1:8000
 */

const DEFAULT_API_URL = "http://127.0.0.1:8000";

// ── Keep service worker alive ────────────────────────────────────────────
let keepAliveInterval = null;
function startKeepAlive() {
  if (keepAliveInterval) return;
  keepAliveInterval = setInterval(() => {
    chrome.storage.local.get("__keepalive__", () => {});
  }, 20000);
}
chrome.runtime.onInstalled.addListener(() => { startKeepAlive(); console.log("TrackVerse installed"); });
chrome.runtime.onStartup.addListener(startKeepAlive);
startKeepAlive();

// ── API URL resolution ───────────────────────────────────────────────────
async function getApiUrl() {
  const { apiUrl } = await chrome.storage.sync.get("apiUrl");
  return apiUrl || DEFAULT_API_URL;
}

// ── Message handler ───────────────────────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === "CAPTURE_APPLICATION") {
    saveApplication(message.data)
      .then((result) => sendResponse({ success: true, result }))
      .catch((err) => sendResponse({ success: false, error: err.message }));
    return true; // keep async channel open — fixes Bug 2's message-drop symptom
  }
  if (message.type === "KEEPALIVE") {
    sendResponse({ alive: true });
    return true;
  }
});

// ── Save to backend ───────────────────────────────────────────────────────
async function saveApplication(data) {
  const apiUrl = await getApiUrl();
  const payload = {
    name: data.name || "Unknown Position",
    organization: data.organization || "Unknown Organization",
    type: data.type || "Internship",
    platform: data.platform || "Other",
    status: "Applied",
    url: data.url || "",
    jd_text: data.jd_text || "",
    deadline: data.deadline || null,
  };

  const response = await fetch(`${apiUrl}/api/applications/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Backend ${response.status}: ${text}`);
  }

  const result = await response.json();

  const { recentCaptures = [] } = await chrome.storage.local.get("recentCaptures");
  recentCaptures.unshift({ ...payload, id: result.id, savedAt: Date.now() });
  await chrome.storage.local.set({ recentCaptures: recentCaptures.slice(0, 20) });

  return result;
}
