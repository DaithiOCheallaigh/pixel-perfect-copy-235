import { projects, type Project } from "./projects";

export { caseStudyPath } from "./caseStudyPath";

/** Next published case study in /work order, wrapping round; coming-soon and unlisted projects are skipped. */
export function getNextProject(id: string): Project | null {
  const list = projects.filter((p) => !p.comingSoon && p.listed !== false);
  const index = list.findIndex((p) => p.id === id);
  if (index < 0 || list.length < 2) return null;
  return list[(index + 1) % list.length];
}
