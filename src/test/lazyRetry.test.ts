import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHUNK_RELOAD_KEY, isChunkLoadError, reloadOnceForChunkError, retryImport } from "@/lib/lazyRetry";

const CHUNK_MESSAGE = "Failed to fetch dynamically imported module: https://www.lacunadigital.io/assets/IndustryLanding-CLw1PmXH.js";

describe("retryImport", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("resolves when the importer fails twice and then succeeds", async () => {
    const importer = vi.fn()
      .mockRejectedValueOnce(new TypeError(CHUNK_MESSAGE))
      .mockRejectedValueOnce(new TypeError(CHUNK_MESSAGE))
      .mockResolvedValueOnce({ default: "page" });
    const result = retryImport(importer);
    await vi.advanceTimersByTimeAsync(299);
    expect(importer).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(importer).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(599);
    expect(importer).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual({ default: "page" });
    expect(importer).toHaveBeenCalledTimes(3);
  });

  it("rejects with the last error after three failures", async () => {
    const importer = vi.fn()
      .mockRejectedValueOnce(new Error("first"))
      .mockRejectedValueOnce(new Error("second"))
      .mockRejectedValueOnce(new Error("third"));
    const result = retryImport(importer);
    const settled = expect(result).rejects.toThrow("third");
    await vi.advanceTimersByTimeAsync(900);
    await settled;
    expect(importer).toHaveBeenCalledTimes(3);
  });
});

describe("isChunkLoadError", () => {
  it.each([
    ["Vite/Chrome", new TypeError(CHUNK_MESSAGE)],
    ["Firefox", new TypeError("error loading dynamically imported module: https://example.com/assets/a.js")],
    ["Safari", new TypeError("Importing a module script failed.")],
    ["webpack message", new Error("Loading chunk 12 failed.")],
    ["webpack name", Object.assign(new Error("timeout"), { name: "ChunkLoadError" })],
  ])("matches the %s error", (_label, err) => {
    expect(isChunkLoadError(err)).toBe(true);
  });

  it("does not match an ordinary runtime error", () => {
    expect(isChunkLoadError(new TypeError("x is not a function"))).toBe(false);
    expect(isChunkLoadError(undefined)).toBe(false);
  });
});

describe("reloadOnceForChunkError", () => {
  const originalLocation = window.location;
  let reload: ReturnType<typeof vi.fn>;
  let store: Map<string, string>;

  beforeEach(() => {
    store = new Map();
    vi.stubGlobal("sessionStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
      removeItem: (k: string) => void store.delete(k),
    });
    reload = vi.fn();
    Object.defineProperty(window, "location", { configurable: true, value: { href: "http://localhost/", pathname: "/", reload } });
  });

  afterEach(() => {
    Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("reloads once, then not again within 60 seconds", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-03T12:00:00Z"));
    expect(reloadOnceForChunkError(new TypeError(CHUNK_MESSAGE))).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(store.get(CHUNK_RELOAD_KEY)).toBe(String(Date.now()));

    vi.setSystemTime(new Date("2026-12-03T12:00:59Z"));
    expect(reloadOnceForChunkError(new TypeError(CHUNK_MESSAGE))).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);

    vi.setSystemTime(new Date("2026-12-03T12:01:01Z"));
    expect(reloadOnceForChunkError(new TypeError(CHUNK_MESSAGE))).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("does not reload for a non-chunk error", () => {
    expect(reloadOnceForChunkError(new TypeError("x is not a function"))).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(store.size).toBe(0);
  });

  it("does not reload or throw when storage is blocked", () => {
    vi.stubGlobal("sessionStorage", {
      getItem: () => { throw new Error("blocked"); },
      setItem: () => { throw new Error("blocked"); },
    });
    expect(reloadOnceForChunkError(new TypeError(CHUNK_MESSAGE))).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });
});
