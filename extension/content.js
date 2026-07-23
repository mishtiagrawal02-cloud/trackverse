/*
 * TrackVerse content.js
 *
 * Fixes baked in from the start (see PRD "Known Issues"):
 *   Bug 1 — context invalidation: isExtensionAlive() guard before every send
 *   Bug 3 — LinkedIn DOM race: 800ms delay + MutationObserver on SPA nav
 *   Bug 6 (partial, frontend side) — confirmation-page detection as PRIMARY
 *          trigger, click detection demoted to fallback
 *
 * Deadline capture: attempts a best-effort deadline extraction from the
 * page text so the backend can auto-create a calendar entry immediately.
 */

(function () {
  "use strict";

  // ── Runtime guard — fixes Bug 1 ─────────────────────────────────────────
  function isExtensionAlive() {
    return !!(chrome?.runtime?.id);
  }

  function safeSendMessage(message) {
    if (!isExtensionAlive()) {
      console.error("TrackVerse: extension context invalidated, skipping send");
      return;
    }
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        console.error("TrackVerse sendMessage error:", chrome.runtime.lastError.message);
        return;
      }
      if (response?.success) console.log("TrackVerse: captured");
      else console.error("TrackVerse: capture failed", response?.error);
    });
  }

  // ── Keep SW alive from the content script side too ──────────────────────
  setInterval(() => {
    if (!isExtensionAlive()) return;
    chrome.runtime.sendMessage({ type: "KEEPALIVE" }, () => void chrome.runtime.lastError);
  }, 25000);

  // ── Dedup guard ───────────────────────────────────────────────────────────
  let lastCapturedKey = "";
  let lastCaptureTime = 0;
  function isDuplicate(key) {
    return key === lastCapturedKey && Date.now() - lastCaptureTime < 15000;
  }
  function markCaptured(key) { lastCapturedKey = key; lastCaptureTime = Date.now(); }

  // ── Bad capture filter ────────────────────────────────────────────────────
  const BAD_NAMES = [
    "jobs | linkedin", "search all jobs | linkedin", "linkedin",
    "feed | linkedin", "candidate detail", "home | linkedin",
    "", "null", "undefined",
  ];
  function isBadCapture(data) {
    const name = (data.name || "").toLowerCase().trim();
    if (!name || name.length < 3) return true;
    if (BAD_NAMES.includes(name)) return true;
    if (name === (data.organization || "").toLowerCase().trim()) return true;
    return false;
  }

  // ── Platform detection ────────────────────────────────────────────────────
  const PLATFORM_MAP = {
    "linkedin.com": "LinkedIn", "unstop.com": "Unstop", "devfolio.co": "Devfolio",
    "devpost.com": "Devpost", "internshala.com": "Internshala", "dare2compete.com": "Dare2Compete",
  };
  function getPlatform() {
    const host = window.location.hostname;
    for (const [domain, name] of Object.entries(PLATFORM_MAP)) {
      if (host.includes(domain)) return name;
    }
    return "Other";
  }

  // ── Type classification ───────────────────────────────────────────────────
  function classifyType(name = "", org = "", platform = "") {
    const t = `${name} ${org} ${platform}`.toLowerCase();
    if (/hackathon|hack|sprint|challenge|build/.test(t)) return "Hackathon";
    if (/fellowship|fellow|scholar|residency/.test(t)) return "Fellowship";
    if (/research|lab|phd|professor/.test(t)) return "Research";
    if (/intern|internship|trainee/.test(t)) return "Internship";
    if (["Devfolio", "Devpost"].includes(platform)) return "Hackathon";
    if (platform === "Internshala") return "Internship";
    return "Internship";
  }

  // ── Deadline best-effort extraction ───────────────────────────────────────
  function extractDeadline() {
    const text = document.body?.innerText?.slice(0, 3000) || "";
    const match = text.match(
      /deadline[:\s]*([A-Za-z]{3,9}\s+\d{1,2},?\s*\d{4}|\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/i
    );
    return match ? match[1] : null; // backend/browser can parse further; kept raw here
  }

  // ── Platform-specific parsers ─────────────────────────────────────────────
  function parseLinkedIn() {
    const name =
      document.querySelector(".job-details-jobs-unified-top-card__job-title h1")?.innerText?.trim() ||
      document.querySelector(".jobs-unified-top-card__job-title")?.innerText?.trim() ||
      document.querySelector("h1")?.innerText?.trim() || document.title;
    const organization =
      document.querySelector(".job-details-jobs-unified-top-card__company-name a")?.innerText?.trim() ||
      document.querySelector(".jobs-unified-top-card__company-name")?.innerText?.trim() || "LinkedIn";
    return { name, organization };
  }
  function parseUnstop() {
    const name = document.querySelector(".competition-title h1")?.innerText?.trim() ||
      document.querySelector("h1")?.innerText?.trim() || document.title;
    const organization = document.querySelector(".company-name")?.innerText?.trim() ||
      document.querySelector(".organizer-name")?.innerText?.trim() || "Unstop";
    return { name, organization };
  }
  function parseDevfolio() {
    const name = document.querySelector(".hackathon-name")?.innerText?.trim() ||
      document.querySelector("h1")?.innerText?.trim() || document.title;
    const organization = document.querySelector(".organizer")?.innerText?.trim() || "Devfolio";
    return { name, organization };
  }
  function parseInternshala() {
    const name = document.querySelector(".profile")?.innerText?.trim() ||
      document.querySelector("h1")?.innerText?.trim() || document.title;
    const organization = document.querySelector(".company-name a")?.innerText?.trim() || "Internshala";
    return { name, organization };
  }
  function parseGeneric() {
    return {
      name: document.querySelector("h1")?.innerText?.trim() || document.title,
      organization: window.location.hostname.replace("www.", ""),
    };
  }

  function parsePage() {
    const platform = getPlatform();
    let parsed;
    switch (platform) {
      case "LinkedIn": parsed = parseLinkedIn(); break;
      case "Unstop": parsed = parseUnstop(); break;
      case "Devfolio": parsed = parseDevfolio(); break;
      case "Internshala": parsed = parseInternshala(); break;
      default: parsed = parseGeneric(); break;
    }
    const type = classifyType(parsed.name, parsed.organization, platform);
    return {
      ...parsed, type, platform,
      url: window.location.href,
      jd_text: document.body?.innerText?.slice(0, 5000) || "",
      deadline: extractDeadline(),
    };
  }

  // ── Capture ────────────────────────────────────────────────────────────────
  function capture(source) {
    const data = parsePage();
    if (isBadCapture(data)) { console.log("TrackVerse: bad capture blocked", data); return; }
    const key = `${data.organization}__${data.name}`;
    if (isDuplicate(key)) return;
    markCaptured(key);
    console.log(`TrackVerse: capturing [${source}]`, data);
    safeSendMessage({ type: "CAPTURE_APPLICATION", data });
  }

  // ── PRIMARY trigger — confirmation page detection ────────────────────────
  const CONFIRMATION_PATTERNS = [
    /application.*(submitted|sent|received|confirmed)/i,
    /successfully.*(applied|registered|submitted)/i,
    /thank.?you.*(applying|registering|submission)/i,
    /you.*(applied|registered|submitted)/i,
    /application.*success/i,
  ];
  function checkConfirmationPage() {
    const text = document.body?.innerText?.substring(0, 2000) || "";
    if (CONFIRMATION_PATTERNS.some((p) => p.test(text))) {
      setTimeout(() => capture("confirmation-page"), 800); // let DOM settle — fixes Bug 3 pattern generally
    }
  }
  if (document.readyState === "complete" || document.readyState === "interactive") {
    checkConfirmationPage();
  } else {
    document.addEventListener("DOMContentLoaded", checkConfirmationPage);
  }

  // SPA navigation watcher — LinkedIn/Unstop never reload the page
  let lastUrl = window.location.href;
  new MutationObserver(() => {
    if (window.location.href !== lastUrl) {
      lastUrl = window.location.href;
      setTimeout(checkConfirmationPage, 1000);
    }
  }).observe(document.body, { childList: true, subtree: true });

  // ── SECONDARY trigger — click fallback ────────────────────────────────────
  const APPLY_TRIGGERS = ["easy apply", "submit application", "complete application", "apply now", "register now", "submit registration"];
  const CLICK_BLOCKLIST = ["search", "filter", "sort", "view", "see all", "load more", "back", "cancel", "close", "sign in", "join", "follow", "connect", "message", "save", "share"];

  document.addEventListener("click", (e) => {
    const el = e.target?.closest("button, a, [role='button']");
    if (!el) return;
    const text = el.innerText?.toLowerCase().trim() || "";
    if (!text) return;
    const isTrigger = APPLY_TRIGGERS.some((t) => text.includes(t));
    const isBlocked = CLICK_BLOCKLIST.some((b) => text.includes(b));
    if (!isTrigger || isBlocked) return;
    setTimeout(() => capture("click"), 1500); // fixes Bug 3 — wait for React DOM to settle
  }, true);

  console.log("TrackVerse content script loaded on:", getPlatform(), window.location.href);
})();
