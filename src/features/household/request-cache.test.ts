import { describe, expect, it, vi } from "vitest";
import { RequestCache } from "./request-cache";

describe("household request cache", () => {
  it("shares a pending request and reuses fresh data on a later page visit", async () => {
    const cache = new RequestCache<string>();
    const read = vi.fn(async () => "open ledger");
    const first = cache.load("user:home", read, 60_000);
    expect(cache.load("user:home", read, 60_000)).toBe(first);
    await expect(first).resolves.toBe("open ledger");
    await expect(cache.load("user:home", read, 60_000)).resolves.toBe("open ledger");
    expect(cache.get("user:another-home").value).toBeUndefined();
    expect(read).toHaveBeenCalledOnce();
  });

  it("returns the last known value while an expired entry revalidates", async () => {
    const clock = vi.spyOn(Date, "now");
    try {
      clock.mockReturnValue(10_000);
      const cache = new RequestCache<string>();
      cache.set("user:home", "last known", 60_000);
      clock.mockReturnValue(70_000);
      const read = Promise.withResolvers<string>();
      const pending = cache.load("user:home", () => read.promise, 60_000);
      expect(cache.get("user:home").value).toBe("last known");
      read.resolve("refreshed");
      await pending;
      expect(cache.get("user:home").value).toBe("refreshed");
    } finally {
      clock.mockRestore();
    }
  });

  it("keeps the displayed result when refreshing after a write and ignores an older read", async () => {
    const cache = new RequestCache<string>();
    cache.set("user:home", "warm", 60_000);
    const oldRead = Promise.withResolvers<string>();
    const pending = cache.load("user:home", () => oldRead.promise, 60_000, true);

    cache.expire("user:home");
    expect(cache.get("user:home").value).toBe("warm");
    await cache.load("user:home", async () => "updated", 60_000);
    oldRead.resolve("before update");
    await pending;
    expect(cache.get("user:home").value).toBe("updated");
  });

  it("drops an old account's data even if a request finishes after sign-out", async () => {
    const cache = new RequestCache<string>();
    const oldRead = Promise.withResolvers<string>();
    const pending = cache.load("user:home", () => oldRead.promise, 60_000);
    cache.clear();
    oldRead.resolve("previous account");
    await pending;
    expect(cache.get("user:home")).toEqual({});
  });

  it("keeps data on a transient read failure and removes it when membership is denied", async () => {
    const unavailable = new Error("offline");
    const denied = new Error("membership denied");
    const cache = new RequestCache<string>((error) => error === denied);
    cache.set("user:home", "warm membership", 60_000);

    await expect(cache.load("user:home", async () => { throw unavailable; }, 60_000, true)).rejects.toBe(unavailable);
    expect(cache.get("user:home")).toEqual({ value: "warm membership", error: unavailable });
    await expect(cache.load("user:home", async () => { throw denied; }, 60_000, true)).rejects.toBe(denied);
    expect(cache.get("user:home")).toEqual({ value: undefined, error: denied });
  });
});
