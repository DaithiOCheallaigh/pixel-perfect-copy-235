import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));

import SparkPasswordGate from "@/components/SparkPasswordGate";
import { projects } from "@/data/projects";

describe("MedEd Workspace takedown", () => {
  it("redirects /work/spark to /work while the project is hidden", () => {
    expect(projects.find((p) => p.id === "spark")?.hidden).toBe(true);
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
    expect(screen.getByText("Work index")).toBeInTheDocument();
    expect(screen.queryByText("Secret case study")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/password/i)).not.toBeInTheDocument();
  });
});
