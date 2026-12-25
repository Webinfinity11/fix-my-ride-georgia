import { growthDb } from "@/lib/growthDb";

const HOSTS: [RegExp, string][] = [
  [/(^|\.)google\./, "google"], [/(^|\.)(facebook\.com|fb\.me|messenger\.com)$/, "facebook"],
  [/(^|\.)instagram\.com$/, "instagram"], [/(^|\.)tiktok\.com$/, "tiktok"], [/(^|\.)(youtube\.com|youtu\.be)$/, "youtube"],
];

export function visitSource(referrer: string, search: string, host: string): string | null {
  const params = new URLSearchParams(search);
  const tagged = (params.get("utm_source") ?? "").toLowerCase();
  if (tagged) return HOSTS.map(([, name]) => name).find((name) => tagged.includes(name)) ?? "other";
  // Ad clicks often arrive without a referrer.
  if (params.has("fbclid")) return "facebook";
  if (params.has("gclid")) return "google";
  if (!referrer) return "direct";
  try {
    const from = new URL(referrer).hostname;
    if (from === host) return null;
    return HOSTS.find(([pattern]) => pattern.test(from))?.[1] ?? "other";
  } catch {
    return "other";
  }
}

/** Once per visit, note only which kind of place it came from. */
export function recordVisitSource() {
  const { hostname, pathname, search } = window.location;
  if (window.__fixupPrerenderCapture || navigator.webdriver) return;
  if (hostname === "localhost" || hostname === "127.0.0.1" || pathname.startsWith("/dashboard")) return;
  try {
    if (sessionStorage.getItem("visit-source")) return;
    sessionStorage.setItem("visit-source", "1");
  } catch {
    return; // Without storage every page load would count again.
  }
  const source = visitSource(document.referrer, search, hostname);
  // A failure (for one, the table not being there yet) must not touch the visit.
  if (source) void growthDb.from("visit_sources").insert({ source }).then(() => undefined, () => undefined);
}
