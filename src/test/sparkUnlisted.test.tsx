import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import SparkPasswordGate from "@/components/SparkPasswordGate";
import { projects } from "@/data/projects";

describe("MedEd Workspace while unlisted", () => {
  it("still renders the password gate at /work/spark", async () => {
    expect(projects.find((p) => p.id === "spark")?.listed).toBe(false);
    render(
      <HelmetProvider>
        <MemoryRouter initialEntries={["/work/spark"]}>
          <Routes>
            <Route path="/work" element={<div>Work index</div>} />
            <Route path="/work/spark" element={<SparkPasswordGate><div>Secret case study</div></SparkPasswordGate>} />
          </Routes>
        </MemoryRouter>
      </HelmetProvider>,
    );
    expect(await screen.findByLabelText(/password/i)).toBeInTheDocument();
    expect(screen.queryByText("Work index")).not.toBeInTheDocument();
    expect(screen.queryByText("Secret case study")).not.toBeInTheDocument();
  });
});
