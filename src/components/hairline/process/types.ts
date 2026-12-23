import type { FigureMount, Tour } from "../core";

export interface ProcessFigure {
  /** What the drawing shows, for people who can't see it. */
  label: string;
  /** How strongly the figure answers; each figure reads it in its own unit. */
  value: number;
  /** Where the unseen pointer stops while the figure plays by itself; null lifts it off. */
  tour: Tour;
  mount: FigureMount;
}
