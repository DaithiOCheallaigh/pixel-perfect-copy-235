/** Case studies with their own bespoke page component and /work route. */
const bespokePaths: Record<string, string> = {
  spark: "/work/spark",
  "marsh-design-system": "/work/marsh-design-system",
  "marsh-internal-tooling": "/work/marsh-internal-tooling",
};

/** Kept import-free so entry-bundle pages can link to case studies without pulling in projects.ts. */
export const caseStudyPath = (id: string) => bespokePaths[id] ?? `/case/${id}`;
