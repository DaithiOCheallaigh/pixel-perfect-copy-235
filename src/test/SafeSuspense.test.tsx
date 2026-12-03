import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SafeSuspense } from "@/components/SafeSuspense";

const Boom = (): never => {
  throw new TypeError("Failed to fetch dynamically imported module: /assets/voxel-arc.js");
};

describe("SafeSuspense", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => vi.restoreAllMocks());

  it("renders the fallback when the child throws during render", () => {
    render(
      <SafeSuspense fallback={<h1>Static heading</h1>} name="Hero">
        <Boom />
      </SafeSuspense>,
    );
    expect(screen.getByRole("heading", { name: "Static heading" })).toBeInTheDocument();
    expect(console.warn).toHaveBeenCalledWith("[SafeSuspense Hero]", expect.any(TypeError));
  });

  it("renders the child when nothing fails", () => {
    render(
      <SafeSuspense fallback={<h1>Static heading</h1>}>
        <p>Animated heading</p>
      </SafeSuspense>,
    );
    expect(screen.getByText("Animated heading")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Static heading" })).not.toBeInTheDocument();
  });
});
