import { lazy, type ComponentType, type LazyExoticComponent } from "react";

const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk|ChunkLoadError/i;

export const CHUNK_RELOAD_KEY = "lacuna:chunk-reload";
const RELOAD_WINDOW_MS = 60_000;

/** True when the error is a failed download of a code-split chunk (Chrome/Vite, Firefox, Safari, webpack wording). */
export function isChunkLoadError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { message?: unknown; name?: unknown };
  const text = typeof err === "string" ? err : `${typeof e.name === "string" ? e.name : ""} ${typeof e.message === "string" ? e.message : ""}`;
  return CHUNK_ERROR_RE.test(text);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Calls `importer` up to `attempts` times, waiting baseDelayMs × 2^(n−1) between tries; rethrows the last error. */
export async function retryImport<T>(importer: () => Promise<T>, attempts = 3, baseDelayMs = 300): Promise<T> {
  let lastError: unknown;
  for (let n = 1; n <= attempts; n++) {
    try {
      return await importer();
    } catch (err) {
      lastError = err;
      if (n < attempts) await wait(baseDelayMs * 2 ** (n - 1));
    }
  }
  throw lastError;
}

/** React.lazy with retries, so one skipped chunk request does not fail the component. */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>,
  options?: { attempts?: number; baseDelayMs?: number },
): LazyExoticComponent<T> {
  return lazy(() => retryImport(importer, options?.attempts, options?.baseDelayMs));
}

/**
 * Reloads the page once for a chunk-load error (a stale or skipped chunk), at most once per 60 s per tab.
 * Returns true when a reload was started; false for other errors, a recent reload or unusable storage.
 */
export function reloadOnceForChunkError(err: unknown): boolean {
  if (!isChunkLoadError(err)) return false;
  try {
    const storage = window.sessionStorage;
    const last = Number(storage.getItem(CHUNK_RELOAD_KEY));
    if (Number.isFinite(last) && last > 0 && Date.now() - last < RELOAD_WINDOW_MS) return false;
    storage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
