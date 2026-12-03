import { createHash } from "node:crypto";

// Best-effort per-instance protection; serverless replicas do not share this state.
const windows = new Map<string, { count: number; expires: number }>();
let active = 0;
let total = { count: 0, expires: 0 };
export function acquireGuestSlot(headers: Headers, now = Date.now()) {
  for (const [key, entry] of windows) if (entry.expires <= now) windows.delete(key);
  if (total.expires <= now) total = { count: 0, expires: now + 3600000 };
  const ip = headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for") ?? "unknown";
  const key = createHash("sha256").update(ip.split(",")[0].trim()).digest("hex");
  const entry = windows.get(key) ?? { count: 0, expires: now + 600000 };
  if (active >= 4 || total.count >= 100 || entry.count >= 10 || (!windows.has(key) && windows.size >= 2000)) return null;
  entry.count += 1;
  total.count += 1;
  windows.set(key, entry);
  active += 1;
  let released = false;
  return () => { if (!released) { active -= 1; released = true; } };
}
