import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SafeSuspense } from "@/components/SafeSuspense";
import type { ProcessFigureName } from "@/components/hairline/process/ProcessFigure";
import { lazyWithRetry } from "@/lib/lazyRetry";
import { cn } from "@/lib/utils";

const ProcessFigure = lazyWithRetry(() => import("@/components/hairline/process/ProcessFigure"));

export interface ProcessStep {
  num: string;
  title: string;
  text: string;
  figure: ProcessFigureName;
}

/**
 * Process steps as a sideways-scrolling row of cards, each with a line drawing that plays while its
 * card is the current one. Swipe, trackpad, arrow keys, the step rail and the arrows all move it.
 */
export const ProcessSlider = ({ steps, label }: { steps: ProcessStep[]; label: string }) => {
  const track = useRef<HTMLOListElement>(null);
  /** Where a button or key is taking the row, so the cards it passes on the way don't become current. */
  const heading = useRef<number | null>(null);
  const settle = useRef<number>();
  const [current, setCurrent] = useState(0);
  const reduce = useReducedMotion();
  const last = steps.length - 1;

  const offsets = useCallback(() => {
    const el = track.current;
    if (!el) return [];
    const start = (el.children[0] as HTMLElement).offsetLeft;
    const end = el.scrollWidth - el.clientWidth;
    return Array.from(el.children, (child) => Math.min((child as HTMLElement).offsetLeft - start, end));
  }, []);

  const sync = useCallback(() => {
    const el = track.current;
    if (!el || heading.current !== null) return;
    const stops = offsets();
    setCurrent(stops.reduce((best, x, i) => (Math.abs(x - el.scrollLeft) < Math.abs(stops[best] - el.scrollLeft) ? i : best), 0));
  }, [offsets]);

  const onScroll = () => {
    window.clearTimeout(settle.current);
    settle.current = window.setTimeout(() => {
      heading.current = null;
      sync();
    }, 140);
    sync();
  };

  useEffect(() => () => window.clearTimeout(settle.current), []);

  const goTo = (index: number) => {
    const next = Math.max(0, Math.min(last, index));
    const el = track.current;
    if (!el || next === current) return;
    heading.current = next;
    setCurrent(next);
    el.scrollTo({ left: offsets()[next], behavior: reduce ? "instant" : "smooth" });
  };

  const onKeyDown = (event: KeyboardEvent) => {
    const to = { ArrowLeft: current - 1, ArrowRight: current + 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    goTo(to);
  };

  return (
    <div role="region" aria-roledescription="carousel" aria-label={label}>
      <ol
        ref={track}
        tabIndex={0}
        aria-label={`${label}: ${steps.length} steps`}
        onScroll={onScroll}
        onKeyDown={onKeyDown}
        onPointerDown={() => { heading.current = null; }}
        onWheel={() => { heading.current = null; }}
        className="relative flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain rounded-2xl [scrollbar-width:none] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background md:gap-6 [&::-webkit-scrollbar]:hidden"
      >
        {steps.map((step, i) => (
          <li
            key={step.num}
            aria-current={i === current ? "step" : undefined}
            className="grid w-[88%] shrink-0 snap-start content-start overflow-hidden rounded-2xl border border-border bg-card md:grid-cols-[1.25fr_1fr] md:content-stretch"
          >
            <SafeSuspense name={`process-${step.figure}`} fallback={<div aria-hidden="true" className="aspect-[5/4] w-full self-center" />}>
              <ProcessFigure
                name={step.figure}
                play={i === current}
                className="w-full scale-110 self-center [--hairline-hi:hsl(var(--foreground))] [--hairline-plate:hsl(var(--card))] [--hairline-stroke:1] [touch-action:pan-x_pan-y] dark:[--hairline-edge:#85858a] dark:[--hairline-lo:#3a3a3f] dark:[--hairline-mid:#58585e]"
              />
            </SafeSuspense>
            <div className="flex flex-col px-6 pb-6 md:justify-center md:py-8 md:pl-2 md:pr-8">
              <span className="mb-2 font-mono-label text-primary">{step.num}</span>
              <h4 className="mb-3 text-xl font-bold tracking-tight text-foreground md:text-2xl">{step.title}</h4>
              <p className="text-[15px] leading-[1.7] text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex items-center gap-4 md:mt-6 md:gap-8">
        <div className="flex min-w-0 flex-1 gap-1.5 md:gap-3">
          {steps.map((step, i) => (
            <button
              key={step.num}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Step ${i + 1}: ${step.title}`}
              aria-current={i === current ? "step" : undefined}
              className="group min-h-11 min-w-0 flex-1 rounded-sm text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className={cn("block h-px transition-colors", i === current ? "bg-foreground" : "bg-border group-hover:bg-muted-foreground")} />
              <span className={cn("mt-2 block font-mono-label text-xs transition-colors", i === current ? "text-foreground" : "text-muted-foreground")}>{step.num}</span>
            </button>
          ))}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="icon" className="h-11 w-11 rounded-full" disabled={current === 0} onClick={() => goTo(current - 1)} aria-label="Previous step">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" className="h-11 w-11 rounded-full" disabled={current === last} onClick={() => goTo(current + 1)} aria-label="Next step">
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
