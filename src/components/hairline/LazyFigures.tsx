import type { ComponentType } from "react";
import type { HairlineProps } from "@lucasmarkes/hairline/react";
import { SafeSuspense } from "@/components/SafeSuspense";
import { lazyWithRetry } from "@/lib/lazyRetry";
import { cn } from "@/lib/utils";

/*
 * Hairline's decorative pointer-following line figures, split out of the entry bundle.
 * Each export has the name and props of the package's own component. While the chunk loads, or
 * if it fails, an empty box with the figure's classes and 5:4 shape holds the layout.
 */
type FigureName = "Plug" | "Loupe" | "Riffle" | "Exploded" | "Laptop" | "Branches" | "Plot";

const lazyFigure = (name: FigureName): ComponentType<HairlineProps> => {
  const Figure = lazyWithRetry(() =>
    import("./figures").then((m) => ({ default: m[name] as ComponentType<HairlineProps> })),
  );
  const LazyFigure = (props: HairlineProps) => (
    <SafeSuspense name={`hairline-${name}`} fallback={<div aria-hidden="true" className={cn("aspect-[5/4]", props.className)} />}>
      <Figure {...props} />
    </SafeSuspense>
  );
  LazyFigure.displayName = `Lazy${name}`;
  return LazyFigure;
};

export const Plug = lazyFigure("Plug");
export const Loupe = lazyFigure("Loupe");
export const Riffle = lazyFigure("Riffle");
export const Exploded = lazyFigure("Exploded");
export const Laptop = lazyFigure("Laptop");
export const Branches = lazyFigure("Branches");
export const Plot = lazyFigure("Plot");
