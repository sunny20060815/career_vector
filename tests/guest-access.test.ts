import { beforeEach, describe, expect, it, vi } from "vitest";

describe("guest request limits", () => {
  beforeEach(() => vi.resetModules());
  it("limits one IP, recovers after the window and releases slots once", async () => {
    const { acquireGuestSlot } = await import("@/lib/guest-rate-limit");
    const headers = new Headers({ "x-vercel-forwarded-for": "192.0.2.1" });
    for (let i = 0; i < 10; i++) {
      const release = acquireGuestSlot(headers, 1000);
      expect(release).not.toBeNull();
      release!(); release!();
    }
    expect(acquireGuestSlot(headers, 1000)).toBeNull();
    expect(acquireGuestSlot(headers, 601001)).not.toBeNull();
  });
  it("bounds concurrent work across different IPs", async () => {
    const { acquireGuestSlot } = await import("@/lib/guest-rate-limit");
    const releases = Array.from({ length: 4 }, (_, i) => acquireGuestSlot(new Headers({ "x-vercel-forwarded-for": `192.0.2.${i}` }), 1000));
    expect(releases.every(Boolean)).toBe(true);
    expect(acquireGuestSlot(new Headers({ "x-vercel-forwarded-for": "192.0.2.10" }), 1000)).toBeNull();
    releases.forEach((release) => release!());
  });
});
