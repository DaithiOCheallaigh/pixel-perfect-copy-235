import { beforeEach, describe, expect, it } from "vitest";
import { CV_ACCESS_KEY, readCvAccess } from "@/components/CvDownloadGate";

const DAY = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;
const store = (entry: unknown) => window.localStorage.setItem(CV_ACCESS_KEY, JSON.stringify(entry));

describe("CV download gate", () => {
  beforeEach(() => window.localStorage.clear());

  it("asks for an email when nothing is stored", () => expect(readCvAccess(NOW)).toBeNull());

  it("skips the email step for 30 days after an unlock", () => {
    store({ url: "/docs/cv.pdf", at: NOW - 30 * DAY });
    expect(readCvAccess(NOW)).toBe("/docs/cv.pdf");
  });

  it("asks again once the unlock is older than 30 days", () => {
    store({ url: "/docs/cv.pdf", at: NOW - 30 * DAY - 1 });
    expect(readCvAccess(NOW)).toBeNull();
  });

  it("ignores a stored link that does not point at the site's documents", () => {
    store({ url: "https://example.com/cv.pdf", at: NOW });
    expect(readCvAccess(NOW)).toBeNull();
  });
});
