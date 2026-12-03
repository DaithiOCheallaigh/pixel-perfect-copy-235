import { describe, expect, it } from "vitest";
import { WORK_CARDS } from "@/components/blog/FluidUIDemos";
import { projects } from "@/data/projects";

const FIELDS = ["id", "title", "subtitle", "workDescription", "tags", "pillImage"] as const;

describe("Fluid-interfaces demo /work cards", () => {
  it("lists the four demo projects in order", () => {
    expect(WORK_CARDS.map((card) => card.id)).toEqual([
      "spark",
      "marsh-internal-tooling",
      "marsh-design-system",
      "digital-tipping",
    ]);
  });

  it.each(WORK_CARDS.map((card) => [card.id, card] as const))(
    "keeps the local %s card identical to projects.ts",
    (id, card) => {
      const project = projects.find((p) => p.id === id);
      expect(project).toBeDefined();
      const expected = Object.fromEntries(FIELDS.map((field) => [field, project?.[field]]));
      expect(Object.keys(card).sort()).toEqual([...FIELDS].sort());
      expect(card).toEqual(expected);
    },
  );
});
