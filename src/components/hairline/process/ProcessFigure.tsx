import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { inject, tour } from "../core";
import { binders } from "./binders";
import { handoff } from "./handoff";
import { lanes } from "./lanes";
import { pit } from "./pit";
import { sketch } from "./sketch";
import { sockets } from "./sockets";
import { workbench } from "./workbench";

const figures = { sketch, handoff, pit, lanes, binders, sockets, workbench };
export type ProcessFigureName = keyof typeof figures;

interface ProcessFigureProps {
  name: ProcessFigureName;
  /** Plays the figure by itself until a pointer arrives. Holds still under reduced motion. */
  play?: boolean;
  className?: string;
}

/** One of the seven line drawings for the MedEd process steps. Loaded through ProcessSlider only. */
export default function ProcessFigure({ name, play = false, className }: ProcessFigureProps) {
  const stage = useRef<HTMLDivElement>(null);
  const drawing = useRef<SVGSVGElement>(null);
  const figure = figures[name];

  useEffect(() => {
    if (!stage.current || !drawing.current) return;
    inject(document);
    const handle = figure.mount({ stage: stage.current, svg: drawing.current, read: { textContent: null } }, figure.value);
    return () => handle.destroy();
  }, [figure]);

  useEffect(() => {
    if (!play || !stage.current) return;
    const lap = tour(stage.current, figure.tour);
    return () => lap.stop();
  }, [figure, play]);

  return (
    <div ref={stage} role="img" aria-label={figure.label} data-hairline={name} className={cn("aspect-[5/4]", className)}>
      <svg ref={drawing} viewBox="0 0 400 320" aria-hidden="true" />
    </div>
  );
}
